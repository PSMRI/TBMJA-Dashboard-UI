import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export interface TrendPoint {
  x: string;
  y: number;
}

export function TrendLine({ data, color = "var(--series-1)" }: { data: TrendPoint[]; color?: string }) {
  return (
    <div className="h-48 px-2 py-3">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
          <XAxis dataKey="x" tick={{ fontSize: 11, fill: "var(--ink-3)" }} />
          <YAxis tick={{ fontSize: 11, fill: "var(--ink-3)" }} width={40} />
          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8, borderColor: "var(--line)" }} />
          <Line type="monotone" dataKey="y" stroke={color} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
