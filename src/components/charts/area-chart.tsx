'use client';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from 'next-themes';
import { createChart, ColorType, AreaSeries, type IChartApi, type ISeriesApi, type AreaData, type Time } from 'lightweight-charts';
import { getChartTheme } from '@/lib/chart-theme';

interface LWAreaChartProps {
  data: { time: string | number; value: number }[];
  height?: number;
  color?: string;
}

export function LWAreaChart({ data, height = 200, color = '#3B82F6' }: LWAreaChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Area'> | null>(null);
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!containerRef.current || !mounted) return;

    const isDark = resolvedTheme !== 'light';
    const ct = getChartTheme(isDark);

    const chart = createChart(containerRef.current, {
      width: containerRef.current.clientWidth,
      height,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: ct.textColor,
        fontSize: 11,
      },
      grid: {
        vertLines: { color: ct.gridColor },
        horzLines: { color: ct.gridColor },
      },
      crosshair: {
        vertLine: { color: ct.crosshairColor, width: 1 },
        horzLine: { color: ct.crosshairColor, width: 1 },
      },
      rightPriceScale: {
        borderColor: ct.borderColor,
      },
      timeScale: {
        borderColor: ct.borderColor,
        fixLeftEdge: true,
        fixRightEdge: true,
      },
      handleScroll: false,
      handleScale: false,
    });

    const series = chart.addSeries(AreaSeries, {
      topColor: `${color}44`,
      bottomColor: `${color}00`,
      lineColor: color,
      lineWidth: 2,
      crosshairMarkerRadius: 4,
      crosshairMarkerBorderColor: color,
      crosshairMarkerBackgroundColor: ct.markerBg,
    });

    const formattedData: AreaData<Time>[] = data.map(d => ({
      time: d.time as Time,
      value: d.value,
    }));

    if (formattedData.length > 0) {
      series.setData(formattedData);
      chart.timeScale().fitContent();
    }

    chartRef.current = chart;
    seriesRef.current = series;

    const resizeObserver = new ResizeObserver(entries => {
      if (entries[0] && chartRef.current) {
        chartRef.current.applyOptions({ width: entries[0].contentRect.width });
      }
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      chart.remove();
    };
  }, [data, height, color, resolvedTheme, mounted]);

  return <div ref={containerRef} className="w-full" style={{ height }} />;
}
