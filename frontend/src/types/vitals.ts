export type VitalReading = {
  patientId: string;
  timestamp: string;
  heartRate: number;
  spO2: number;
  systolic: number;
  diastolic: number;
};

export type PatientViewModel = {
  patientId: string;
  latest: VitalReading;
  history: VitalReading[];
  isPaused: boolean;
};

export type ConnectionStatus = "connecting" | "connected" | "disconnected";
