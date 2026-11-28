import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  Clock,
  Boxes,
  Layers,
  Sparkles,
  Percent,
  Calendar,
  RefreshCw,
  AlertCircle,
  Table as TableIcon,
} from 'lucide-react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';
import { AnalyticsSummary, AnalyticsHistory } from '@/types/api';
import { OccupancyChart } from '@/components/analytics/occupancy-chart';

export const AnalyticsPage: React.FC = () => {
  // 1. Analytics Summary Query (3s polling)
  const summaryQuery = useQuery({
    queryKey: queryKeys.analytics.summary(),
    queryFn: async () => {
      const resp = await api.get<AnalyticsSummary>('/api/v1/analytics/summary/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  // 2. 7-Day History Query (3s polling)
  const historyQuery = useQuery({
    queryKey: queryKeys.analytics.history(),
    queryFn: async () => {
      const resp = await api.get<AnalyticsHistory>('/api/v1/analytics/history/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  const summary = summaryQuery.data;
  const history = historyQuery.data?.history || [];
  const timezone = historyQuery.data?.timezone || 'Asia/Kolkata (IST)';

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
            Warehouse Analytics & Occupancy
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            7-day historical storage trends, utilization metrics and capacity intelligence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-mono text-charcoal bg-surface px-3 py-1.5 rounded-lg border border-border shadow-xs">
            <Clock className="w-3.5 h-3.5 text-navy" />
            <span>TIMEZONE: {timezone}</span>
          </div>

          <div className="flex items-center gap-2 text-xs font-mono text-charcoal-400 bg-surface px-3 py-1.5 rounded-lg border border-border shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYNC: 3s ACTIVE</span>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* Summary KPI Cards                                                   */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Total Storage Capacity
            </span>
            <div className="text-3xl font-display font-bold text-charcoal mt-1">
              {summary?.total_capacity ?? 24}
            </div>
            <span className="text-[11px] text-charcoal-400">Excludes transient transfer slot A1</span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-canvas border border-border flex items-center justify-center text-charcoal-600">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Currently Occupied
            </span>
            <div className="text-3xl font-display font-bold text-emerald-800 mt-1">
              {summary?.occupied_count ?? 0}
            </div>
            <span className="text-[11px] text-emerald-700 font-mono">
              Active stored pallets
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Available Capacity
            </span>
            <div className="text-3xl font-display font-bold text-charcoal mt-1">
              {summary?.free_count ?? 24}
            </div>
            <span className="text-[11px] text-charcoal-400 font-mono">
              Free storage locations
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-canvas border border-border flex items-center justify-center text-charcoal-600">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Utilization Rate
            </span>
            <div className="text-3xl font-display font-bold text-navy mt-1">
              {(summary?.occupancy_percentage ?? 0).toFixed(2)}%
            </div>
            <span className="text-[11px] text-navy font-mono">
              Across 24 locations
            </span>
          </div>
          <div className="w-11 h-11 rounded-xl bg-canvas border border-border flex items-center justify-center text-navy">
            <Percent className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 7-Day Visual Occupancy Trend Chart                                  */}
      {/* =================================================================== */}
      <div className="bg-surface rounded-xl border border-border p-6 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-canvas rounded-lg border border-border text-navy">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-semibold text-charcoal">
                7-Day Occupancy History
              </h2>
              <p className="text-xs text-text-secondary">
                Daily occupied vs free storage slots recorded at midnight in {timezone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                summaryQuery.refetch();
                historyQuery.refetch();
              }}
              className="p-1.5 rounded-md hover:bg-canvas text-charcoal-400 hover:text-charcoal border border-border transition-colors"
              title="Refresh analytics data"
            >
              <RefreshCw
                className={`w-4 h-4 ${summaryQuery.isFetching || historyQuery.isFetching ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {historyQuery.isLoading ? (
          <div className="h-80 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-charcoal-400 animate-spin" />
            <p className="text-xs text-text-secondary">Calculating 7-day occupancy metrics...</p>
          </div>
        ) : historyQuery.isError ? (
          <div className="h-80 flex flex-col items-center justify-center space-y-2 text-red-600">
            <AlertCircle className="w-8 h-8" />
            <p className="text-sm font-semibold">Failed to load historical analytics</p>
          </div>
        ) : (
          <div className="pt-2">
            <OccupancyChart data={history} compact={false} />
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* Accessible Historical Tabular View                                  */}
      {/* =================================================================== */}
      <div className="bg-surface rounded-xl border border-border shadow-card overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <TableIcon className="w-4 h-4 text-navy" />
            <h3 className="text-base font-display font-semibold text-charcoal">
              Tabular Historical Records
            </h3>
          </div>
          <span className="text-xs text-text-secondary font-mono">
            {history.length} observation dates recorded
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" aria-label="7-Day Historical Occupancy Data">
            <thead className="bg-canvas border-b border-border text-charcoal-500 font-mono uppercase text-[11px]">
              <tr>
                <th scope="col" className="px-5 py-3.5 font-semibold">Observation Date</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Occupied Storage</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Available Slots</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Occupancy Rate</th>
                <th scope="col" className="px-5 py-3.5 font-semibold">Operational Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-sans">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-text-secondary">
                    No historical records available.
                  </td>
                </tr>
              ) : (
                history.map((record) => (
                  <tr key={record.date} className="hover:bg-canvas/60 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-medium text-charcoal">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-charcoal-400" />
                        <span>{record.date}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono">
                      <span className="font-bold text-emerald-800">{record.occupied_count}</span>
                      <span className="text-charcoal-400"> / 24 slots</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono">
                      <span className="font-bold text-charcoal-700">{record.free_count}</span>
                      <span className="text-charcoal-400"> / 24 slots</span>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-navy">
                      {record.occupancy_percentage.toFixed(2)}%
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-medium ${
                          record.occupancy_percentage >= 80
                            ? 'bg-amber-100 text-amber-800 border border-amber-200'
                            : record.occupancy_percentage >= 20
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {record.occupancy_percentage >= 80
                          ? 'HIGH DENSITY'
                          : record.occupancy_percentage >= 20
                          ? 'NORMAL LOAD'
                          : 'LOW LOAD'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
