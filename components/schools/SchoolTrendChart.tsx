"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface SchoolTrendChartProps {
  schoolId: string;
  schoolName: string;
  currentEnrollment: number;
  currentAttendancePct: number | null;
  compact?: boolean;
}

interface TrendPoint {
  month: string;
  enrollment: number;
  attendancePct: number;
}

const MONTHS = ["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"];

// Deterministic 6-month demonstration series anchored to the selected school's live roster and metrics.
function buildTrendSeries(
  schoolId: string,
  currentEnrollment: number,
  currentAttendancePct: number | null,
): TrendPoint[] {
  const seed = schoolId.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const baseAtt = currentAttendancePct ?? 88;

  const enrollOffsets = [-1, -1, 0, -1, 0, 0];
  const attOffsets = [3, 1, 2, -2, -1, 0];

  return MONTHS.map((month, idx) => {
    const isLast = idx === MONTHS.length - 1;
    const enrollDelta = isLast ? 0 : enrollOffsets[(idx + seed) % enrollOffsets.length];
    const attDelta = isLast ? 0 : attOffsets[(idx + seed) % attOffsets.length];

    return {
      month,
      enrollment: Math.max(0, currentEnrollment + enrollDelta),
      attendancePct: Math.min(100, Math.max(40, Math.round(baseAtt + attDelta))),
    };
  });
}

export default function SchoolTrendChart({
  schoolId,
  schoolName,
  currentEnrollment,
  currentAttendancePct,
  compact = false,
}: SchoolTrendChartProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const data = useMemo(
    () => buildTrendSeries(schoolId, currentEnrollment, currentAttendancePct),
    [schoolId, currentEnrollment, currentAttendancePct],
  );

  const maxEnrollment = Math.max(4, currentEnrollment + 2);

  return (
    <div>
      <div className="card-header" style={{ marginBottom: 8 }}>
        <div>
          <h3 style={{ margin: 0 }}>Enrollment &amp; attendance trends (last 6 months)</h3>
          <div className="meta-line">
            <span>{schoolName}</span>
            <span aria-hidden="true">·</span>
            <span>Demo history anchored to current roster ({currentEnrollment})</span>
            {currentAttendancePct !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span>Current avg attendance {currentAttendancePct}%</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div style={{ width: "100%", height: compact ? 220 : 260 }}>
        {mounted ? (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="month"
                tick={{ fill: "#64748b", fontSize: 12 }}
                axisLine={{ stroke: "#e2e8f0" }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                allowDecimals={false}
                domain={[0, maxEnrollment]}
                tick={{ fill: "#1d4ed8", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[50, 100]}
                unit="%"
                tick={{ fill: "#059669", fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#ffffff",
                  border: "1px solid #e2e8f0",
                  borderRadius: 8,
                  fontSize: 12.5,
                  boxShadow: "0 4px 12px rgba(15, 23, 42, 0.08)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: 12.5, paddingTop: 8 }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="enrollment"
                name="Enrolled students"
                stroke="#1d4ed8"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#1d4ed8", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="attendancePct"
                name="Attendance (%)"
                stroke="#059669"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#059669", strokeWidth: 0 }}
                activeDot={{ r: 5 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div
            style={{
              height: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "var(--surface)",
              borderRadius: 8,
            }}
          >
            <span className="small muted">Loading trend chart…</span>
          </div>
        )}
      </div>
    </div>
  );
}
