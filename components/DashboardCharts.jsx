"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { formatRsPlain } from "@/lib/calculations";

export function MonthlyRevenueChart({ data = [] }) {
  const hasData = data && data.some((item) => item.revenue > 0);

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-xs text-ink-muted border border-dashed border-ivory-border rounded-xl bg-ivory/40">
        No revenue recorded yet this year.
      </div>
    );
  }

  function CustomTooltip({ active, payload, label }) {
    if (active && payload && payload.length) {
      return (
        <div className="bg-plum text-ivory p-2.5 rounded-lg text-xs shadow-lg border border-mauve">
          <p className="font-semibold text-clay mb-1">{label}</p>
          <p className="font-heading font-bold">{formatRsPlain(payload[0].value, false)}</p>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E9E2DC" vertical={false} />
          <XAxis
            dataKey="month"
            stroke="#77717A"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "#E9E2DC" }}
          />
          <YAxis
            stroke="#77717A"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val) => (val >= 1000 ? `₹${val / 1000}k` : `₹${val}`)}
          />
          <Tooltip content={<CustomTooltip />} />
          <Bar
            dataKey="revenue"
            fill="#302735"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProjectStatusChart({ data = [] }) {
  const hasData = data && data.length > 0;

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-xs text-ink-muted border border-dashed border-ivory-border rounded-xl bg-ivory/40">
        No projects available to display.
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={80}
            paddingAngle={3}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${value} project(s)`, name]}
            contentStyle={{
              backgroundColor: "#302735",
              borderRadius: "8px",
              color: "#FAF6F0",
              fontSize: "12px",
              border: "1px solid #826C7B",
            }}
          />
          <Legend
            verticalAlign="bottom"
            height={36}
            iconType="circle"
            formatter={(value) => (
              <span className="text-xs text-ink font-medium">{value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
