import { VitalChart } from "./VitalChart";
import type { PatientViewModel } from "../types/vitals";

type PatientCardProps = {
  patient: PatientViewModel;
  isExpanded: boolean;
  onExpand: (patientId: string) => void;
  onTogglePatient: (patientId: string) => void;
};

export function PatientCard({ patient, isExpanded, onExpand, onTogglePatient }: PatientCardProps) {
  const { latest } = patient;

  return (
    <article className={`patient-card ${patient.isPaused ? "is-paused" : ""}`}>
      <button className="card-summary" type="button" onClick={() => onExpand(patient.patientId)}>
        <div>
          <p className="eyebrow">Patient</p>
          <h2>{patient.patientId}</h2>
        </div>
        <div className="summary-vitals" aria-label={`Current vitals for ${patient.patientId}`}>
          <VitalStat label="HR" value={latest.heartRate} unit="bpm" />
          <VitalStat label="SpO2" value={latest.spO2} unit="%" />
          <VitalStat label="BP" value={`${latest.systolic}/${latest.diastolic}`} unit="mmHg" />
        </div>
      </button>

      <div className="card-actions">
        <span className="timestamp">Updated {new Date(latest.timestamp).toLocaleTimeString()}</span>
        <button
          className="stream-button"
          type="button"
          onClick={() => onTogglePatient(patient.patientId)}
        >
          {patient.isPaused ? "Start" : "Stop"}
        </button>
      </div>

      {isExpanded ? (
        <div className="detail-view">
          <VitalChart
            color="#d14343"
            data={patient.history}
            label="Heart rate"
            metric="heartRate"
            unit="bpm"
            yDomain={[45, 125]}
          />
          <VitalChart
            color="#2563eb"
            data={patient.history}
            label="SpO2"
            metric="spO2"
            unit="%"
            yDomain={[88, 101]}
          />
        </div>
      ) : null}
    </article>
  );
}

function VitalStat({ label, value, unit }: { label: string; value: number | string; unit: string }) {
  return (
    <span className="vital-stat">
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{unit}</small>
    </span>
  );
}
