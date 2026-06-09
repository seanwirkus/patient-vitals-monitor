# Patient Vital Monitor

A local real-time patient vital monitoring application with a TypeScript WebSocket backend and a React SPA frontend.

## Requirements

- Node.js 20+
- npm 10+

## Install

```bash
cd patient-vitals-monitor
npm install
```

## Run

```bash
npm start
```

This starts:

- Backend health check: `http://localhost:4000/health`
- Backend WebSocket: `ws://localhost:4000`
- Frontend SPA: `http://localhost:5173`

## Configuration

Backend environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `HTTP_PORT` | `4000` | HTTP and WebSocket server port. |
| `PORT` | `4000` | Fallback server port when `HTTP_PORT` is not set. |
| `PATIENT_COUNT` | `5` | Number of simulated patients. |
| `TICK_MS` | `1000` | Broadcast interval in milliseconds. |

Frontend environment variables:

| Variable | Default | Description |
| --- | --- | --- |
| `FRONTEND_PORT` | `5173` | Vite dev server port. |
| `VITE_WS_URL` | `ws://localhost:4000` | WebSocket endpoint used by the SPA. |

Example:

```bash
HTTP_PORT=4100 VITE_WS_URL=ws://localhost:4100 FRONTEND_PORT=5174 npm start
```

## WebSocket Messages

The backend broadcasts one JSON vital-reading object per active patient every second:

```json
{
  "patientId": "patient-1",
  "timestamp": "2026-05-01T18:30:00.000Z",
  "heartRate": 82,
  "spO2": 97,
  "systolic": 118,
  "diastolic": 74
}
```

On connection, the backend sends an initial snapshot:

```json
{
  "type": "snapshot",
  "patients": []
}
```

The frontend can pause or resume an individual patient's stream for its own WebSocket connection:

```json
{ "type": "pause", "patientId": "patient-1" }
```

```json
{ "type": "resume", "patientId": "patient-1" }
```

## Libraries Used

- `ws`: WebSocket server implementation.
- `React`: SPA UI.
- `Vite`: local dev server and frontend build tooling.
- `Recharts`: live heart-rate and SpO2 line charts.
- `concurrently`: runs backend and frontend together during development.
- `tsx` and `typescript`: TypeScript execution and type checking.

## Implementation Notes

- The backend maintains smooth simulated patient state and clamps generated vitals to the required ranges.
- The frontend keeps a rolling two-minute history per patient based on received stream messages.
- Charts use a fixed two-minute x-axis window and stop advancing while that patient's stream is paused.
- The WebSocket hook reconnects with exponential backoff and replays paused patient controls after reconnecting.
- Paused patient cards are greyed out and do not receive new chart points until resumed.

## Validation

```bash
npm run typecheck
npm run build
```

## Assumptions and Limitations

- This is an in-memory simulator; no readings are persisted.
- Pause/resume is scoped to the current WebSocket client, not global backend patient state.
- Authentication, patient demographics, alert thresholds, and audit logs are intentionally out of scope.
- With more time, useful stretch goals would include threshold-based alarms, persisted historical playback, unit tests for the simulator and stream hook, and end-to-end tests around reconnect and pause/resume behavior.
