import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Boxes,
  Battery,
  Cpu,
  Percent,
  ArrowRight,
  ArrowDownToLine,
  TrendingUp,
  Clock,
  Package,
} from 'lucide-react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/features/auth/use-auth';
import { AnalyticsSummary, AnalyticsHistory, Shuttle, StorageLocation } from '@/types/api';
import { WarehouseGrid } from '@/components/warehouse/warehouse-grid';
import { LocationDetailDialog } from '@/components/warehouse/location-detail-dialog';
import { LoadPalletDialog } from '@/components/warehouse/load-pallet-dialog';
import { UnloadPalletDialog } from '@/components/warehouse/unload-pallet-dialog';
import { OccupancyChart } from '@/components/analytics/occupancy-chart';
import { cn } from '@/lib/utils';

export const DashboardPage: React.FC = () => {
  const { role } = useAuth();
  const isTechnician = role === 'Technician';
  const canMutate = role === 'Admin' || role === 'Technician';

  // 1. Fetch Shuttle Status (Authorized for all roles, poll every 3s)
  const shuttleQuery = useQuery({
    queryKey: queryKeys.shuttle(),
    queryFn: async () => {
      const resp = await api.get<Shuttle>('/api/v1/shuttle/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  // 2. Fetch Storage Locations (All roles, poll every 3s)
  const locationsQuery = useQuery({
    queryKey: queryKeys.warehouse.locations(),
    queryFn: async () => {
      const resp = await api.get<StorageLocation[]>('/api/v1/warehouse/locations/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  // 3. Admin & Auditor: fetch /api/v1/analytics/summary/ and history
  const analyticsQuery = useQuery({
    queryKey: queryKeys.analytics.summary(),
    queryFn: async () => {
      const resp = await api.get<AnalyticsSummary>('/api/v1/analytics/summary/');
      return resp.data;
    },
    enabled: !isTechnician,
    refetchInterval: 3000,
  });

  const historyQuery = useQuery({
    queryKey: queryKeys.analytics.history(),
    queryFn: async () => {
      const resp = await api.get<AnalyticsHistory>('/api/v1/analytics/history/');
      return resp.data;
    },
    enabled: !isTechnician,
    refetchInterval: 3000,
  });

  // Derived metrics calculation for Technician (who cannot access /analytics endpoints)
  const derivedMetrics: AnalyticsSummary | null = React.useMemo(() => {
    if (!locationsQuery.data) return null;
    const storageSlots = locationsQuery.data.filter((loc) => !loc.is_transfer_point && loc.code !== 'A1');
    const total_capacity = 24;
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
  }, [locationsQuery.data]);

  const metrics = isTechnician ? derivedMetrics : analyticsQuery.data;
  const isMetricsLoading = isTechnician ? locationsQuery.isLoading : analyticsQuery.isLoading;
  const isMetricsError = isTechnician ? locationsQuery.isError : analyticsQuery.isError;
  const shuttle = shuttleQuery.data;
  const locations = locationsQuery.data || [];

  // Dialog & Selection State
  const [selectedLocation, setSelectedLocation] = useState<StorageLocation | null>(null);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [loadDialogOpen, setLoadDialogOpen] = useState(false);
  const [preselectedDest, setPreselectedDest] = useState<string | null>(null);

  const [unloadDialogOpen, setUnloadDialogOpen] = useState(false);
  const [targetLocationCode, setTargetLocationCode] = useState<string>('');
  const [targetPallet, setTargetPallet] = useState<{
    id: number;
    pallet_number: string;
    product_name: string;
    quantity: number;
  } | null>(null);

  const handleSelectLocation = (loc: StorageLocation) => {
    setSelectedLocation(loc);
    setDetailDialogOpen(true);
  };

  const handleStartLoad = (destCode?: string) => {
    setDetailDialogOpen(false);
    setPreselectedDest(destCode ?? null);
    setLoadDialogOpen(true);
  };

  const handleStartUnload = (loc: StorageLocation) => {
    if (!loc.pallet) return;
    setDetailDialogOpen(false);
    setTargetLocationCode(loc.code);
    setTargetPallet({
      id: loc.pallet.id,
      pallet_number: loc.pallet.pallet_number,
      product_name: loc.pallet.product_name,
      quantity: loc.pallet.quantity,
    });
    setUnloadDialogOpen(true);
  };

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
            Warehouse Overview
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Real-time automated storage matrix, shuttle telemetry and occupancy intelligence.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-charcoal-400 bg-surface px-3 py-1.5 rounded-md border border-border w-fit shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYNC: 3s ACTIVE</span>
          </div>

          {canMutate && (
            <button
              onClick={() => handleStartLoad()}
              disabled={(metrics?.free_count ?? 0) === 0}
              className={cn(
                'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold shadow-xs transition-colors',
                (metrics?.free_count ?? 0) > 0
                  ? 'bg-charcoal hover:bg-charcoal-800 text-white'
                  : 'bg-charcoal-200 text-charcoal-400 cursor-not-allowed'
              )}
            >
              <ArrowDownToLine className="w-3.5 h-3.5" />
              <span>Load Pallet</span>
            </button>
          )}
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
                  {metrics?.total_capacity ?? 24}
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
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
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
            <span className="font-mono text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200 text-[11px] font-semibold">
              {metrics ? `${metrics.occupied_count} SLOTS` : '--'}
            </span>
          </div>
        </div>

        {/* Card 3: Free Locations */}
        <div className="bg-surface rounded-xl border border-border p-5 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-text-secondary">
            <span className="text-xs font-semibold uppercase tracking-wider">Available Slots</span>
            <div className="w-2.5 h-2.5 rounded-full bg-slate-400" />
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
            <span className="font-mono text-charcoal-700 bg-canvas px-1.5 py-0.5 rounded border border-border text-[11px] font-semibold">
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
                  {(metrics?.occupancy_percentage ?? 0).toFixed(2)}
                </span>
                <span className="text-base font-semibold text-charcoal">%</span>
              </div>
            )}
          </div>
          {/* Progress Bar */}
          <div className="mt-3">
            <div className="w-full h-1.5 bg-canvas rounded-full overflow-hidden border border-border">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, metrics?.occupancy_percentage || 0))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* Live Warehouse Map & Sidebar Info Layout                            */}
      {/* =================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 5x5 Warehouse Grid (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Boxes className="w-5 h-5 text-navy" />
              <h2 className="text-lg font-display font-semibold text-charcoal">
                Live Warehouse Matrix
              </h2>
            </div>
            <Link
              to="/warehouse"
              className="text-xs font-semibold text-navy hover:text-navy-700 flex items-center gap-1 group"
            >
              <span>Operations page</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <WarehouseGrid
            locations={locations}
            onSelectLocation={handleSelectLocation}
            selectedLocationCode={selectedLocation?.code}
          />
        </div>

        {/* Right: Shuttle & Analytics/Controls (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Autonomous Shuttle Telemetry Card */}
          <div className="bg-surface rounded-xl border border-border p-5 shadow-card space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-canvas rounded-lg border border-border text-navy">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-display font-semibold text-charcoal">
                    Autonomous Shuttle System
                  </h3>
                  <span className="text-[11px] text-text-secondary">Physical transit unit</span>
                </div>
              </div>

              <span
                className={cn(
                  'px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider',
                  shuttle?.status === 'IDLE' ? 'bg-emerald-100 text-emerald-800' :
                  shuttle?.status === 'BUSY' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                  'bg-red-100 text-red-800'
                )}
              >
                {shuttle?.status || 'IDLE'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">
                  Unit Identifier
                </span>
                <div className="text-lg font-mono font-bold text-charcoal">
                  {shuttle?.identifier || 'SH-001'}
                </div>
                <span className="text-[11px] text-text-secondary">Grid A1–E5</span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400">
                    Battery Power
                  </span>
                  <span className="text-xs font-mono font-bold text-charcoal">
                    {shuttle?.battery_level ?? 98}%
                  </span>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <Battery className="w-4 h-4 text-navy shrink-0" />
                  <div className="w-full h-2 bg-canvas rounded-full overflow-hidden border border-border">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        (shuttle?.battery_level ?? 98) > 50 ? 'bg-emerald-500' :
                        (shuttle?.battery_level ?? 98) > 20 ? 'bg-amber-500' : 'bg-red-500'
                      )}
                      style={{ width: `${shuttle?.battery_level ?? 98}%` }}
                    />
                  </div>
                </div>
                <span className="text-[11px] text-emerald-600 font-medium">Optimal operational voltage</span>
              </div>
            </div>
          </div>

          {/* Conditional panel: Analytics Chart for Admin/Auditor OR Quick Actions for Technician */}
          {!isTechnician ? (
            <div className="bg-surface rounded-xl border border-border p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-navy" />
                  <h3 className="text-sm font-display font-semibold text-charcoal">
                    7-Day Occupancy Trend
                  </h3>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-semibold text-navy hover:text-navy-700 flex items-center gap-1 group"
                >
                  <span>Full report</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-charcoal-400 font-mono">
                <Clock className="w-3 h-3 text-charcoal-400" />
                <span>Timezone: {historyQuery.data?.timezone || 'Asia/Kolkata (IST)'}</span>
              </div>

              {historyQuery.data?.history ? (
                <OccupancyChart data={historyQuery.data.history} compact={true} />
              ) : (
                <div className="h-44 flex items-center justify-center text-xs text-text-secondary bg-canvas rounded-lg border border-border">
                  Loading trend data...
                </div>
              )}
            </div>
          ) : (
            <div className="bg-surface rounded-xl border border-border p-5 shadow-card space-y-4">
              <div className="border-b border-border pb-3">
                <h3 className="text-sm font-display font-semibold text-charcoal">
                  Technician Operations Desk
                </h3>
                <p className="text-xs text-text-secondary mt-0.5">
                  Direct warehouse controls and physical slot management
                </p>
              </div>

              <div className="space-y-2.5">
                <button
                  onClick={() => handleStartLoad()}
                  disabled={(metrics?.free_count ?? 0) === 0}
                  className={cn(
                    'w-full flex items-center justify-between p-3 rounded-lg border text-xs font-semibold transition-all',
                    (metrics?.free_count ?? 0) > 0
                      ? 'bg-charcoal text-white hover:bg-charcoal-800 border-charcoal'
                      : 'bg-charcoal-100 text-charcoal-400 border-border cursor-not-allowed'
                  )}
                >
                  <span className="flex items-center gap-2">
                    <ArrowDownToLine className="w-4 h-4" />
                    Load Pallet into Storage
                  </span>
                  <span className="font-mono text-[11px] bg-charcoal-700 px-2 py-0.5 rounded text-white">
                    {metrics?.free_count ?? 0} FREE
                  </span>
                </button>

                <Link
                  to="/inventory"
                  className="w-full flex items-center justify-between p-3 rounded-lg border border-border bg-canvas hover:bg-surface text-charcoal text-xs font-semibold transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-navy" />
                    Search Pallet Inventory
                  </span>
                  <ArrowRight className="w-4 h-4 text-charcoal-400" />
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Location Inspection Dialog */}
      <LocationDetailDialog
        location={selectedLocation}
        open={detailDialogOpen}
        onOpenChange={setDetailDialogOpen}
        onLoadClick={(code) => handleStartLoad(code)}
        onUnloadClick={(loc) => handleStartUnload(loc)}
      />

      {/* Load Pallet Dialog */}
      <LoadPalletDialog
        open={loadDialogOpen}
        onOpenChange={setLoadDialogOpen}
        preselectedDestination={preselectedDest}
        locations={locations}
      />

      {/* Unload Pallet Dialog */}
      <UnloadPalletDialog
        open={unloadDialogOpen}
        onOpenChange={setUnloadDialogOpen}
        locationCode={targetLocationCode}
        pallet={targetPallet}
      />
    </div>
  );
};
