import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Boxes,
  Battery,
  Cpu,
  RefreshCw,
  Percent,
} from 'lucide-react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/features/auth/auth-context';
import { AnalyticsSummary, Shuttle, StorageLocation } from '@/types/api';
import { cn } from '@/lib/utils';

export const DashboardPage: React.FC = () => {
  const { role } = useAuth();
  const isTechnician = role === 'Technician';

  // 1. Fetch Shuttle Status (Authorized for all roles, poll every 3s)
  const shuttleQuery = useQuery({
    queryKey: queryKeys.shuttle(),
    queryFn: async () => {
      const resp = await api.get<Shuttle>('/api/v1/shuttle/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  // 2. Fetch Metrics
  // Admin & Auditor: fetch /api/v1/analytics/summary/
  const analyticsQuery = useQuery({
    queryKey: queryKeys.analytics.summary(),
    queryFn: async () => {
      const resp = await api.get<AnalyticsSummary>('/api/v1/analytics/summary/');
      return resp.data;
    },
    enabled: !isTechnician,
    refetchInterval: 3000,
  });

  // Technician: fetch /api/v1/warehouse/locations/ and derive counts (excluding A1)
  const locationsQuery = useQuery({
    queryKey: queryKeys.warehouse.locations(),
    queryFn: async () => {
      const resp = await api.get<StorageLocation[]>('/api/v1/warehouse/locations/');
      return resp.data;
    },
    enabled: isTechnician,
    refetchInterval: 3000,
  });

  // Derived metrics calculation for Technician
  const derivedMetrics: AnalyticsSummary | null = React.useMemo(() => {
    if (!isTechnician || !locationsQuery.data) return null;
    const storageSlots = locationsQuery.data.filter((loc) => !loc.is_transfer_point);
    const total_capacity = storageSlots.length || 24;
    const occupied_count = storageSlots.filter((loc) => loc.is_occupied || loc.pallet !== null).length;
    const free_count = Math.max(0, total_capacity - occupied_count);
    const occupancy_percentage = total_capacity > 0
      ? Math.round((occupied_count / total_capacity) * 10000) / 100
      : 0;

    return {
      total_capacity,
      occupied_count,
      free_count,
      occupancy_percentage,
    };
  }, [isTechnician, locationsQuery.data]);

  const metrics = isTechnician ? derivedMetrics : analyticsQuery.data;
  const isMetricsLoading = isTechnician ? locationsQuery.isLoading : analyticsQuery.isLoading;
  const isMetricsError = isTechnician ? locationsQuery.isError : analyticsQuery.isError;
  const shuttle = shuttleQuery.data;

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
            Warehouse overview
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Monitor inventory, storage utilization and shuttle status in real time.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-charcoal-400 bg-surface px-3 py-1.5 rounded-md border border-border w-fit">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>SYNC: 3s POLLING ACTIVE</span>
        </div>
      </div>

      {/* =================================================================== */}
      {/* Metric Cards Grid                                                   */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {/* Card 1: Total Storage Capacity */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Storage Capacity</span>
            <Boxes className="w-4 h-4 text-charcoal-400" />
          </div>
          <div className="mt-4">
            {isMetricsLoading ? (
              <div className="h-9 w-20 bg-canvas animate-pulse rounded" />
            ) : isMetricsError ? (
              <span className="text-sm text-red-600 font-medium">Failed to load</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl md:text-4xl font-display font-bold text-charcoal tabular-nums">
                  {metrics?.total_capacity ?? 0}
                </span>
                <span className="text-xs text-text-secondary">slots (excl. A1)</span>
              </div>
            )}
          </div>
          <div className="mt-3 text-xs text-charcoal-400 font-medium">
            24 standard automated rack locations
          </div>
        </div>

        {/* Card 2: Occupied Locations */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Occupied Slots</span>
            <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
          </div>
          <div className="mt-4">
            {isMetricsLoading ? (
              <div className="h-9 w-20 bg-canvas animate-pulse rounded" />
            ) : isMetricsError ? (
              <span className="text-sm text-red-600 font-medium">Failed to load</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl md:text-4xl font-display font-bold text-charcoal tabular-nums">
                  {metrics?.occupied_count ?? 0}
                </span>
                <span className="text-xs text-text-secondary">active pallets</span>
              </div>
            )}
          </div>
          <div className="mt-3 text-xs text-charcoal-400 font-medium flex items-center justify-between">
            <span>Occupied storage</span>
            <span className="font-mono text-red-700 bg-warehouse-occupied px-1.5 py-0.5 rounded border border-warehouse-occupiedBorder text-[11px]">
              {metrics ? `${metrics.occupied_count} SLOTS` : '--'}
            </span>
          </div>
        </div>

        {/* Card 3: Free Locations */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Available Slots</span>
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-4">
            {isMetricsLoading ? (
              <div className="h-9 w-20 bg-canvas animate-pulse rounded" />
            ) : isMetricsError ? (
              <span className="text-sm text-red-600 font-medium">Failed to load</span>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl md:text-4xl font-display font-bold text-charcoal tabular-nums">
                  {metrics?.free_count ?? 0}
                </span>
                <span className="text-xs text-text-secondary">free to store</span>
              </div>
            )}
          </div>
          <div className="mt-3 text-xs text-charcoal-400 font-medium flex items-center justify-between">
            <span>Ready for placement</span>
            <span className="font-mono text-warehouse-freeText bg-warehouse-free px-1.5 py-0.5 rounded border border-warehouse-freeBorder text-[11px]">
              {metrics ? `${metrics.free_count} FREE` : '--'}
            </span>
          </div>
        </div>

        {/* Card 4: Occupancy Rate */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Occupancy Rate</span>
            <Percent className="w-4 h-4 text-charcoal-400" />
          </div>
          <div className="mt-4">
            {isMetricsLoading ? (
              <div className="h-9 w-20 bg-canvas animate-pulse rounded" />
            ) : isMetricsError ? (
              <span className="text-sm text-red-600 font-medium">Failed to load</span>
            ) : (
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl md:text-4xl font-display font-bold text-charcoal tabular-nums">
                  {metrics?.occupancy_percentage.toFixed(2) ?? '0.00'}
                </span>
                <span className="text-base font-semibold text-charcoal">%</span>
              </div>
            )}
          </div>
          {/* Progress Bar */}
          <div className="mt-3">
            <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden border border-border">
              <div
                className="h-full bg-navy rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, metrics?.occupancy_percentage || 0))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* Shuttle Status & Operational Unit                                    */}
      {/* =================================================================== */}
      <div className="bg-surface rounded-xl border border-border p-6 shadow-card">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-canvas rounded-lg border border-border">
              <Cpu className="w-5 h-5 text-navy" />
            </div>
            <div>
              <h2 className="text-lg font-display font-semibold text-charcoal">
                Autonomous Shuttle System
              </h2>
              <p className="text-xs text-text-secondary">
                Physical warehouse transport unit status and power telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => shuttleQuery.refetch()}
              className="p-1.5 rounded-md hover:bg-canvas text-charcoal-400 hover:text-charcoal border border-border transition-colors"
              title="Refresh shuttle status"
            >
              <RefreshCw className={cn('w-4 h-4', shuttleQuery.isFetching && 'animate-spin')} />
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Shuttle Identifier */}
          <div className="flex flex-col space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
              Unit Identifier
            </span>
            {shuttleQuery.isLoading ? (
              <div className="h-8 w-28 bg-canvas animate-pulse rounded" />
            ) : shuttle ? (
              <span className="text-2xl font-mono font-semibold text-charcoal">
                {shuttle.identifier}
              </span>
            ) : (
              <span className="text-sm text-text-secondary font-medium">Shuttle not configured</span>
            )}
            <span className="text-xs text-text-secondary">Assigned to Warehouse Grid A1–E5</span>
          </div>

          {/* Operational Status */}
          <div className="flex flex-col space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
              Operational State
            </span>
            {shuttleQuery.isLoading ? (
              <div className="h-8 w-24 bg-canvas animate-pulse rounded" />
            ) : shuttle ? (
              <div className="flex items-center gap-2.5">
                <span
                  className={cn(
                    'w-3 h-3 rounded-full shrink-0',
                    shuttle.status === 'IDLE' && 'bg-emerald-500',
                    shuttle.status === 'BUSY' && 'bg-amber-500 animate-pulse',
                    shuttle.status === 'OFFLINE' && 'bg-charcoal-400',
                    shuttle.status === 'ERROR' && 'bg-red-500'
                  )}
                />
                <span className="text-xl font-display font-semibold text-charcoal">
                  {shuttle.status}
                </span>
              </div>
            ) : (
              <span className="text-sm text-text-secondary font-medium">--</span>
            )}
            <span className="text-xs text-text-secondary">Ready for load / unload assignments</span>
          </div>

          {/* Battery Level */}
          <div className="flex flex-col space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-charcoal-400">
              Battery Level
            </span>
            {shuttleQuery.isLoading ? (
              <div className="h-8 w-24 bg-canvas animate-pulse rounded" />
            ) : shuttle ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Battery className="w-5 h-5 text-navy shrink-0" />
                  <span className="text-2xl font-display font-bold text-charcoal tabular-nums">
                    {shuttle.battery_level}%
                  </span>
                </div>
                {/* Visual Battery Bar */}
                <div className="w-full h-2 bg-canvas rounded-full overflow-hidden border border-border">
                  <div
                    className={cn(
                      'h-full rounded-full transition-all duration-500',
                      shuttle.battery_level > 50
                        ? 'bg-emerald-500'
                        : shuttle.battery_level > 20
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    )}
                    style={{ width: `${shuttle.battery_level}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-sm text-text-secondary font-medium">--</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
