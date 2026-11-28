import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts';
import { DailyOccupancy } from '@/types/api';

interface OccupancyChartProps {
  data: DailyOccupancy[];
  compact?: boolean;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    color: string;
  }>;
  label?: string;
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    const occupied = payload.find((p) => p.name === 'Occupied Slots')?.value ?? 0;
    const free = payload.find((p) => p.name === 'Free Slots')?.value ?? 0;
    const total = occupied + free;
    const percentage = total > 0 ? Math.round((occupied / total) * 10000) / 100 : 0;

    return (
      <div className="bg-surface p-3 border border-border rounded-lg shadow-dropdown text-xs space-y-1.5 min-w-[160px]">
        <div className="font-mono font-semibold text-charcoal border-b border-border pb-1">
          {label} (IST)
        </div>
        <div className="flex items-center justify-between gap-3 text-navy">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#102A56] inline-block" />
            Occupied:
          </span>
          <span className="font-mono font-bold">{occupied} / {total || 24}</span>
        </div>
        <div className="flex items-center justify-between gap-3 text-charcoal-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#CBD5E1] inline-block" />
            Free:
          </span>
          <span className="font-mono font-bold">{free} / {total || 24}</span>
        </div>
        <div className="flex items-center justify-between gap-3 text-navy font-semibold pt-1 border-t border-border/60">
          <span>Utilization:</span>
          <span className="font-mono">{percentage}%</span>
        </div>
      </div>
    );
  }
  return null;
};

export const OccupancyChart: React.FC<OccupancyChartProps> = ({ data, compact = false }) => {
  const chartHeight = compact ? 220 : 340;

  // Format data for chart
  const formattedData = React.useMemo(() => {
    return data.map((item) => ({
      ...item,
      'Occupied Slots': item.occupied_count,
      'Free Slots': item.free_count,
      displayDate: item.date.slice(5), // 'YYYY-MM-DD' -> 'MM-DD'
    }));
  }, [data]);

  if (!data || data.length === 0) {
    return (
      <div
        className="flex items-center justify-center text-text-secondary text-sm font-medium border border-dashed border-border rounded-lg"
        style={{ height: chartHeight }}
      >
        No historical occupancy data recorded yet.
      </div>
    );
  }

  return (
    <div className="w-full" style={{ height: chartHeight }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={formattedData}
          margin={compact ? { top: 10, right: 10, left: -20, bottom: 0 } : { top: 15, right: 20, left: -10, bottom: 5 }}
        >
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
          <XAxis
            dataKey="displayDate"
            tick={{ fontSize: compact ? 10 : 12, fill: '#64748B', fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={{ stroke: '#CBD5E1' }}
          />
          <YAxis
            domain={[0, 24]}
            ticks={[0, 6, 12, 18, 24]}
            tick={{ fontSize: compact ? 10 : 12, fill: '#64748B', fontFamily: 'var(--font-mono)' }}
            tickLine={false}
            axisLine={{ stroke: '#CBD5E1' }}
          />
          <Tooltip content={<CustomTooltip />} />
          {!compact && (
            <Legend
              wrapperStyle={{ paddingTop: 12, fontSize: 12, fontFamily: 'var(--font-sans)' }}
            />
          )}
          <Bar
            dataKey="Occupied Slots"
            stackId="storage"
            fill="#102A56"
            radius={[0, 0, 0, 0]}
          />
          <Bar
            dataKey="Free Slots"
            stackId="storage"
            fill="#CBD5E1"
            radius={[4, 4, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
