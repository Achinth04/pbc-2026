'use client';
import { useEffect, useState } from 'react';
import { useTheme } from 'next-themes';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getChartTheme } from '@/lib/chart-theme';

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

export function CalibrationChart() {
  const [data, setData] = useState<CalibrationData | null>(null);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme !== 'light';
  const ct = getChartTheme(isDark);

  useEffect(() => {
    fetch('/api/calibration')
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data?.calibration?.length) return null;

  const chartData = data.calibration.map((b) => ({
    predicted: b.predicted,
    actual: b.actual,
    perfect: b.predicted,
    label: b.label,
    count: b.count,
  }));

  const perfDiagColor = isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)';
  const primaryColor = isDark ? '#3B82F6' : '#1D4ED8';

  return (
    <Card className="bg-card border-border">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium">
          AI Calibration{' '}
          <span className="font-mono tabular-nums text-muted-foreground text-xs">
            Brier: {data.brierScore}
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={180}>
          <LineChart data={chartData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }} style={{ background: 'transparent' }}>
            <XAxis
              dataKey="predicted"
              tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              stroke={ct.textColor}
              tick={{ fontSize: 10, fill: ct.textColor }}
            />
            <YAxis
              tickFormatter={(v) => `${(v * 100).toFixed(0)}%`}
              stroke={ct.textColor}
              tick={{ fontSize: 10, fill: ct.textColor }}
              domain={[0, 1]}
            />
            <CartesianGrid stroke={ct.gridColor} />
            <Tooltip
              formatter={(v, name) => [
                `${(Number(v) * 100).toFixed(1)}%`,
                name === 'actual' ? 'Actual' : 'Perfect',
              ]}
              labelFormatter={(label) => `Predicted: ${(Number(label) * 100).toFixed(0)}%`}
              contentStyle={{
                background: ct.tooltipBg,
                border: `1px solid ${ct.tooltipBorder}`,
                borderRadius: '4px',
                fontSize: 11,
                color: ct.tooltipText,
              }}
            />
            <Line
              type="linear"
              dataKey="perfect"
              stroke={perfDiagColor}
              strokeDasharray="4 4"
              dot={false}
              strokeWidth={1}
            />
            <Line
              type="monotone"
              dataKey="actual"
              stroke={primaryColor}
              dot={{ r: 4, fill: primaryColor }}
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
