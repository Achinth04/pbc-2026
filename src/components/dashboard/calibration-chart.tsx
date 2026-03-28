'use client';
import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CalibrationBin {
  label: string;
  predicted: number;
  actual: number;
  count: number;
}

interface CalibrationData {
  calibration: CalibrationBin[];
  brierScore: string;
  totalResolved: number;
  message?: string;
}

// Perfect-calibration diagonal points for reference line
const DIAGONAL = [
  { predicted: 0, perfect: 0 },
  { predicted: 0.5, perfect: 0.5 },
  { predicted: 1, perfect: 1 },
];

export function CalibrationChart() {
  const [data, setData] = useState<CalibrationData | null>(null);

  useEffect(() => {
    fetch('/api/calibration')
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data?.calibration?.length) return null;

  // Merge actual calibration with diagonal for dual-series chart
  const chartData = data.calibration.map((b) => ({
    predicted: b.predicted,
    actual: b.actual,
    perfect: b.predicted,
    label: b.label,
    count: b.count,
  }));

  return (
    <Card className="bg-card border-border rounded-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          AI Calibration{' '}
          <span className="font-mono tabular-nums text-muted-foreground">
            Brier: {data.brierScore}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <XAxis
              dataKey="predicted"
              tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              stroke="#94A3B8"
              tick={{ fontSize: 10 }}
            />
            <YAxis
              tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              stroke="#94A3B8"
              tick={{ fontSize: 10 }}
              domain={[0, 1]}
            />
            <Tooltip
              formatter={(v, name) => [
                `${(Number(v) * 100).toFixed(1)}%`,
                name === 'actual' ? 'Actual' : 'Perfect',
              ]}
              labelFormatter={(label) => `Predicted: ${(Number(label) * 100).toFixed(0)}%`}
              contentStyle={{
                background: '#1E293B',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: '6px',
                fontSize: 11,
              }}
            />
            {/* Perfect calibration diagonal */}
            <Line
              type="linear"
              dataKey="perfect"
              stroke="rgba(255,255,255,0.2)"
              strokeDasharray="4 4"
              dot={false}
              strokeWidth={1}
            />
            {/* Actual calibration curve */}
            <Line
              type="monotone"
              dataKey="actual"
              stroke="#3B82F6"
              dot={{ r: 4, fill: '#3B82F6' }}
              strokeWidth={2}
            />
          </LineChart>
        </ResponsiveContainer>
        <p className="text-xs text-muted-foreground mt-1 font-mono tabular-nums">
          {data.totalResolved} resolved markets
        </p>
      </CardContent>
    </Card>
  );
}
