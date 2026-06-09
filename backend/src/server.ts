import http from "node:http";
import { WebSocketServer, WebSocket } from "ws";

type PatientState = {
  patientId: string;
  heartRate: number;
  spO2: number;
  systolic: number;
  diastolic: number;
};

export type VitalReading = PatientState & {
  timestamp: string;
};

type ClientState = {
  pausedPatientIds: Set<string>;
};

const port = Number(process.env.HTTP_PORT ?? process.env.PORT ?? 4000);
const patientCount = Number(process.env.PATIENT_COUNT ?? 5);
const tickMs = Number(process.env.TICK_MS ?? 1000);

const patientStates = createPatients(patientCount);
const clients = new Map<WebSocket, ClientState>();

const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  res.writeHead(404, { "content-type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

const wss = new WebSocketServer({ server });

wss.on("connection", (socket) => {
  clients.set(socket, { pausedPatientIds: new Set() });
  socket.send(JSON.stringify({ type: "snapshot", patients: patientStates.map(toReading) }));

  socket.on("message", (raw) => {
    const client = clients.get(socket);
    if (!client) return;

    try {
      const message = JSON.parse(raw.toString()) as { type?: string; patientId?: string };
      if (!message.patientId) return;

      if (message.type === "pause") {
        client.pausedPatientIds.add(message.patientId);
      }

      if (message.type === "resume") {
        client.pausedPatientIds.delete(message.patientId);
      }
    } catch {
      socket.send(JSON.stringify({ type: "error", message: "Invalid JSON control message" }));
    }
  });

  socket.on("close", () => {
    clients.delete(socket);
  });
});

setInterval(() => {
  for (const patient of patientStates) {
    advancePatient(patient);
    const reading = JSON.stringify(toReading(patient));

    for (const [socket, client] of clients.entries()) {
      if (socket.readyState !== WebSocket.OPEN || client.pausedPatientIds.has(patient.patientId)) {
        continue;
      }
      socket.send(reading);
    }
  }
}, tickMs);

server.listen(port, () => {
  console.log(`Patient vitals backend listening on http://localhost:${port}`);
  console.log(`WebSocket endpoint available at ws://localhost:${port}`);
});

function createPatients(count: number): PatientState[] {
  return Array.from({ length: count }, (_, index) => ({
    patientId: `patient-${index + 1}`,
    heartRate: randomInt(64, 96),
    spO2: randomInt(94, 100),
    systolic: randomInt(104, 128),
    diastolic: randomInt(66, 84)
  }));
}

function toReading(patient: PatientState): VitalReading {
  return {
    ...patient,
    timestamp: new Date().toISOString()
  };
}

function advancePatient(patient: PatientState): void {
  patient.heartRate = clamp(patient.heartRate + randomInt(-4, 4), 50, 120);
  patient.spO2 = clamp(patient.spO2 + randomInt(-1, 1), 90, 100);
  patient.systolic = clamp(patient.systolic + randomInt(-3, 3), 90, 160);
  patient.diastolic = clamp(patient.diastolic + randomInt(-2, 2), 50, 100);

  if (Math.random() < 0.06) {
    patient.heartRate = clamp(patient.heartRate + randomInt(-12, 12), 50, 120);
  }
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
