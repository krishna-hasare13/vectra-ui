import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Boxes,
  ArrowDownToLine,
  Cpu,
  RefreshCw,
  Sparkles,
  Layers,
  AlertCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/features/auth/use-auth';
import { StorageLocation, Shuttle } from '@/types/api';
import { WarehouseGrid } from '@/components/warehouse/warehouse-grid';
import { LocationDetailDialog } from '@/components/warehouse/location-detail-dialog';
import { LoadPalletDialog } from '@/components/warehouse/load-pallet-dialog';
import { UnloadPalletDialog } from '@/components/warehouse/unload-pallet-dialog';
import { cn } from '@/lib/utils';

export const WarehousePage: React.FC = () => {
  const { role } = useAuth();
  const canMutate = role === 'Admin' || role === 'Technician';

  // 1. Storage Locations Query (Poll every 3 seconds for cross-session sync)
  const locationsQuery = useQuery({
    queryKey: queryKeys.warehouse.locations(),
    queryFn: async () => {
      const resp = await api.get<StorageLocation[]>('/api/v1/warehouse/locations/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  // 2. Shuttle Telemetry Query (Poll every 3 seconds)
  const shuttleQuery = useQuery({
    queryKey: queryKeys.shuttle(),
    queryFn: async () => {
      const resp = await api.get<Shuttle>('/api/v1/shuttle/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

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

  const locations = locationsQuery.data || [];
  const shuttle = shuttleQuery.data;

  // Derived metrics (strictly 24 storage slots, excluding A1)
  const storageSlots = locations.filter((loc) => !loc.is_transfer_point && loc.code !== 'A1');
  const totalCapacity = 24;
  const occupiedCount = storageSlots.filter((loc) => loc.is_occupied || loc.pallet !== null).length;
  const freeCount = Math.max(0, totalCapacity - occupiedCount);
  const occupancyPercent = totalCapacity > 0 ? Math.round((occupiedCount / totalCapacity) * 10000) / 100 : 0;

  // Handlers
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
      {/* Header with Title and Operational Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
            Warehouse Operations
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Physical 5&times;5 storage matrix, autonomous shuttle dispatch, and load/unload operations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-charcoal-400 bg-surface px-3 py-2 rounded-lg border border-border shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYNC: 3s ACTIVE</span>
          </div>

          {canMutate && (
            <button
              onClick={() => handleStartLoad()}
              disabled={freeCount === 0}
              className={cn(
                'inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold shadow-xs transition-colors',
                freeCount > 0
                  ? 'bg-charcoal hover:bg-charcoal-800 text-white'
                  : 'bg-charcoal-200 text-charcoal-400 cursor-not-allowed'
              )}
            >
              <ArrowDownToLine className="w-4 h-4" />
              <span>Load Pallet</span>
            </button>
          )}
        </div>
      </div>

      {/* Operational Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-surface rounded-xl border border-border p-4 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Total Storage</span>
            <div className="text-2xl font-mono font-bold text-charcoal mt-1">24</div>
            <span className="text-[11px] text-charcoal-400">Excludes A1 transfer point</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-canvas border border-border flex items-center justify-center text-charcoal-600">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-border p-4 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Occupied Slots</span>
            <div className="text-2xl font-mono font-bold text-emerald-800 mt-1">{occupiedCount}</div>
            <span className="text-[11px] text-emerald-600 font-mono">{occupancyPercent}% utilized</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-surface rounded-xl border border-border p-4 shadow-card flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Free Capacity</span>
            <div className="text-2xl font-mono font-bold text-charcoal-700 mt-1">{freeCount}</div>
            <span className="text-[11px] text-text-secondary font-mono">{totalCapacity - occupiedCount} slots available</span>
          </div>
          <div className="w-10 h-10 rounded-lg bg-canvas border border-border flex items-center justify-center text-charcoal-500">
            <Sparkles className="w-5 h-5" />
          </div>
        </div>

        {/* Shuttle Telemetry Card */}
        <div className="bg-surface rounded-xl border border-border p-4 shadow-card flex items-center justify-between">
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">Shuttle Telemetry</span>
              <span className={cn(
                'px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase',
                shuttle?.status === 'IDLE' ? 'bg-emerald-100 text-emerald-800' :
                shuttle?.status === 'BUSY' ? 'bg-amber-100 text-amber-800 animate-pulse' :
                'bg-red-100 text-red-800'
              )}>
                {shuttle?.status || 'IDLE'}
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1 font-mono">
              <span className="text-xl font-bold text-charcoal">{shuttle?.identifier || 'SH-001'}</span>
              <span className="text-xs text-charcoal-400 font-semibold">{shuttle?.battery_level ?? 98}%</span>
            </div>
            {/* Battery bar */}
            <div className="w-28 bg-canvas border border-border h-2 rounded-full overflow-hidden mt-1.5">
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
          <div className="w-10 h-10 rounded-lg bg-canvas border border-border flex items-center justify-center text-charcoal-600">
            <Cpu className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Grid Area */}
      {locationsQuery.isLoading ? (
        <div className="bg-surface rounded-xl border border-border p-12 text-center shadow-card space-y-3">
          <RefreshCw className="w-8 h-8 text-charcoal-400 animate-spin mx-auto" />
          <p className="text-sm font-medium text-text-secondary">Connecting to automated warehouse grid...</p>
        </div>
      ) : locationsQuery.isError ? (
        <div className="bg-red-50 rounded-xl border border-red-200 p-8 text-center text-red-800 space-y-2">
          <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
          <p className="font-semibold text-sm">Failed to retrieve warehouse grid state</p>
          <p className="text-xs text-red-600">Please check your network connection or backend service status.</p>
        </div>
      ) : (
        <WarehouseGrid
          locations={locations}
          onSelectLocation={handleSelectLocation}
          selectedLocationCode={selectedLocation?.code}
        />
      )}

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
