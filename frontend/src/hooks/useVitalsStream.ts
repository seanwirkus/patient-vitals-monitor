import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ConnectionStatus, PatientViewModel, VitalReading } from "../types/vitals";

const WINDOW_MS = 2 * 60 * 1000;

type PatientState = {
  latest: VitalReading;
  history: VitalReading[];
};

type SnapshotMessage = {
  type: "snapshot";
  patients: VitalReading[];
};

export function useVitalsStream(wsUrl: string) {
  const [status, setStatus] = useState<ConnectionStatus>("connecting");
  const [patientsById, setPatientsById] = useState<Record<string, PatientState>>({});
  const [pausedPatientIds, setPausedPatientIds] = useState<Set<string>>(() => new Set());
  const pausedRef = useRef(pausedPatientIds);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    pausedRef.current = pausedPatientIds;
  }, [pausedPatientIds]);

  const ingestReading = useCallback((reading: VitalReading) => {
    if (pausedRef.current.has(reading.patientId)) return;

    setPatientsById((current) => {
      const existing = current[reading.patientId];
      const latestTime = Date.parse(reading.timestamp);
      const nextHistory = [...(existing?.history ?? []), reading].filter((point) => {
        return Date.parse(point.timestamp) >= latestTime - WINDOW_MS;
      });

      return {
        ...current,
        [reading.patientId]: {
          latest: reading,
          history: nextHistory
        }
      };
    });
  }, []);

  useEffect(() => {
    let reconnectTimer: number | undefined;
    let reconnectAttempt = 0;
    let closedByHook = false;

    const connect = () => {
      setStatus((current) => (current === "connected" ? current : "connecting"));
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onopen = () => {
        reconnectAttempt = 0;
        setStatus("connected");
        pausedRef.current.forEach((patientId) => {
          socket.send(JSON.stringify({ type: "pause", patientId }));
        });
      };

      socket.onmessage = (event) => {
        const message = JSON.parse(event.data as string) as VitalReading | SnapshotMessage;

        if ("type" in message && message.type === "snapshot") {
          message.patients.forEach(ingestReading);
          return;
        }

        if ("patientId" in message) {
          ingestReading(message);
        }
      };

      socket.onerror = () => {
        socket.close();
      };

      socket.onclose = () => {
        if (closedByHook) return;

        setStatus("disconnected");
        const delayMs = Math.min(1000 * 2 ** reconnectAttempt, 10_000);
        reconnectAttempt += 1;
        reconnectTimer = window.setTimeout(connect, delayMs);
      };
    };

    connect();

    return () => {
      closedByHook = true;
      window.clearTimeout(reconnectTimer);
      socketRef.current?.close();
    };
  }, [ingestReading, wsUrl]);

  const sendPatientControl = useCallback((patientId: string, shouldPause: boolean) => {
    const socket = socketRef.current;
    if (socket?.readyState !== WebSocket.OPEN) return;
    socket.send(JSON.stringify({ type: shouldPause ? "pause" : "resume", patientId }));
  }, []);

  const togglePatient = useCallback(
    (patientId: string) => {
      setPausedPatientIds((current) => {
        const next = new Set(current);
        const shouldPause = !next.has(patientId);

        if (shouldPause) {
          next.add(patientId);
        } else {
          next.delete(patientId);
        }

        pausedRef.current = next;
        sendPatientControl(patientId, shouldPause);
        return next;
      });
    },
    [sendPatientControl]
  );

  const patients = useMemo<PatientViewModel[]>(() => {
    return Object.values(patientsById)
      .map(({ latest, history }) => ({
        patientId: latest.patientId,
        latest,
        history,
        isPaused: pausedPatientIds.has(latest.patientId)
      }))
      .sort((a, b) => a.patientId.localeCompare(b.patientId));
  }, [patientsById, pausedPatientIds]);

  return {
    status,
    patients,
    togglePatient
  };
}
