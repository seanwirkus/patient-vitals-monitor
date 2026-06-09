import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { VitalReading } from "../types/vitals";

type VitalChartProps = {
  data: VitalReading[];
  metric: "heartRate" | "spO2";
  label: string;
  unit: string;
  color: string;
  yDomain: [number, number];
};

export function VitalChart({ data, metric, label, unit, color, yDomain }: VitalChartProps) {
  const latestTimestamp = data.at(-1)?.timestamp;
  const latestTime = latestTimestamp ? Date.parse(latestTimestamp) : Date.now();
  const domain: [number, number] = [latestTime - 2 * 60 * 1000, latestTime];
  const chartData = data.map((point) => ({
    ...point,
    time: Date.parse(point.timestamp)
  }));

  return (
    <section className="chart-panel" aria-label={`${label} chart`}>
      <div className="chart-header">
        <span>{label}</span>
        <strong>{data.at(-1)?.[metric] ?? "--"} {unit}</strong>
      </div>
      <ResponsiveContainer width="100%" height={190}>
        <LineChart data={chartData} margin={{ top: 12, right: 16, bottom: 4, left: -16 }}>
          <CartesianGrid stroke="#d8dee8" strokeDasharray="4 4" vertical={false} />
          <XAxis
            dataKey="time"
            domain={domain}
            tickFormatter={formatTime}
            type="number"
            tick={{ fill: "#697386", fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: "#c8d0dc" }}
          />
          <YAxis
            domain={yDomain}
            tick={{ fill: "#697386", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <Tooltip
            labelFormatter={(value) => formatTime(Number(value))}
            formatter={(value) => [`${value} ${unit}`, label]}
            contentStyle={{
              border: "1px solid #c8d0dc",
              borderRadius: 8,
              boxShadow: "0 12px 28px rgba(15, 23, 42, 0.12)"
            }}
          />
          <Line
            dataKey={metric}
            dot={false}
            isAnimationActive
            stroke={color}
            strokeWidth={2.5}
            type="monotone"
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  );
}

function formatTime(value: number) {
  return new Intl.DateTimeFormat(undefined, {
    minute: "2-digit",
    second: "2-digit"
  }).format(value);
}
