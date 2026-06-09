import { useEffect, useState } from "react";
import { PatientCard } from "./components/PatientCard";
import { useVitalsStream } from "./hooks/useVitalsStream";

const wsUrl = import.meta.env.VITE_WS_URL ?? "ws://localhost:4000";

export function App() {
  const { patients, status, togglePatient } = useVitalsStream(wsUrl);
  const [expandedPatientId, setExpandedPatientId] = useState<string | null>(null);

  useEffect(() => {
    if (!expandedPatientId && patients.length > 0) {
      setExpandedPatientId(patients[0].patientId);
    }
  }, [expandedPatientId, patients]);

  return (
    <main className="app-shell">
      <header className="app-header">
        <div>
          <h1>Patient Vital Monitor</h1>
          <p>Five live simulated patients with per-patient stream controls.</p>
        </div>
        <div className={`connection-pill ${status}`}>
          <span aria-hidden="true" />
          {status}
        </div>
      </header>

      <section className="dashboard-grid" aria-label="Patient dashboard">
        {patients.map((patient) => (
          <PatientCard
            key={patient.patientId}
            isExpanded={expandedPatientId === patient.patientId}
            onExpand={(patientId) => setExpandedPatientId((current) => (
              current === patientId ? null : patientId
            ))}
            onTogglePatient={togglePatient}
            patient={patient}
          />
        ))}
      </section>
    </main>
  );
}
