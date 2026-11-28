import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Boxes,
  Search,
  ArrowUpFromLine,
  Eye,
  RefreshCw,
  QrCode,
  X,
  AlertCircle,
  Package,
} from 'lucide-react';
import { api } from '@/lib/api';
import { queryKeys } from '@/lib/query-client';
import { useAuth } from '@/features/auth/use-auth';
import { Pallet } from '@/types/api';
import { UnloadPalletDialog } from '@/components/warehouse/unload-pallet-dialog';
import { cn } from '@/lib/utils';

export const InventoryPage: React.FC = () => {
  const { role } = useAuth();
  const canMutate = role === 'Admin' || role === 'Technician';

  // 1. Fetch Pallets Query (Poll every 3 seconds for cross-session sync)
  const palletsQuery = useQuery({
    queryKey: queryKeys.warehouse.pallets(),
    queryFn: async () => {
      const resp = await api.get<Pallet[]>('/api/v1/warehouse/pallets/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  const pallets = useMemo(() => palletsQuery.data ?? [], [palletsQuery.data]);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'STORED' | 'UNLOADED'>('ALL');

  // Inspection & Unload Modal State
  const [inspectedPallet, setInspectedPallet] = useState<Pallet | null>(null);
  const [unloadDialogOpen, setUnloadDialogOpen] = useState(false);
  const [targetLocationCode, setTargetLocationCode] = useState('');
  const [targetPallet, setTargetPallet] = useState<{
    id: number;
    pallet_number: string;
    product_name: string;
    quantity: number;
  } | null>(null);

  // Client-Side Multi-field Search and Filter
  const filteredPallets = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return pallets.filter((pallet) => {
      // 1. Storage Status Filter
      if (statusFilter === 'STORED' && !pallet.location) return false;
      if (statusFilter === 'UNLOADED' && pallet.location) return false;

      // 2. Search Text
      if (!q) return true;
      const numMatch = pallet.pallet_number?.toLowerCase().includes(q);
      const barcodeMatch = pallet.barcode?.toLowerCase().includes(q);
      const productMatch = pallet.product_name?.toLowerCase().includes(q);
      const locMatch = pallet.location?.toLowerCase().includes(q);

      return numMatch || barcodeMatch || productMatch || locMatch;
    });
  }, [pallets, searchQuery, statusFilter]);

  // Handle Unload Trigger
  const handleOpenUnload = (pallet: Pallet) => {
    if (!pallet.location) return;
    setTargetLocationCode(pallet.location);
    setTargetPallet({
      id: pallet.id,
      pallet_number: pallet.pallet_number,
      product_name: pallet.product_name,
      quantity: pallet.quantity,
    });
    setUnloadDialogOpen(true);
  };

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
            Pallet Inventory
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Searchable pallet registry, barcode catalog, real-time location assignments and unload operations.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-charcoal-400 bg-surface px-3 py-1.5 rounded-md border border-border w-fit shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYNC: 3s ACTIVE</span>
          </div>

          <button
            onClick={() => palletsQuery.refetch()}
            className="p-2 rounded-lg bg-surface border border-border text-charcoal-500 hover:text-charcoal hover:bg-canvas transition-colors shadow-xs"
            title="Refresh inventory"
          >
            <RefreshCw className={cn('w-4 h-4', palletsQuery.isFetching && 'animate-spin')} />
          </button>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-surface rounded-xl border border-border p-4 shadow-card flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by pallet number, barcode, product, or location..."
            className="w-full pl-10 pr-4 py-2 bg-canvas border border-border rounded-lg text-xs font-medium text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-1 focus:ring-navy focus:border-navy transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 bg-canvas p-1 rounded-lg border border-border text-xs font-medium">
          <button
            onClick={() => setStatusFilter('ALL')}
            className={cn(
              'px-3 py-1.5 rounded-md transition-colors',
              statusFilter === 'ALL'
                ? 'bg-surface text-charcoal font-semibold shadow-xs'
                : 'text-text-secondary hover:text-charcoal'
            )}
          >
            All Pallets ({pallets.length})
          </button>
          <button
            onClick={() => setStatusFilter('STORED')}
            className={cn(
              'px-3 py-1.5 rounded-md transition-colors',
              statusFilter === 'STORED'
                ? 'bg-surface text-emerald-800 font-semibold shadow-xs'
                : 'text-text-secondary hover:text-charcoal'
            )}
          >
            In Storage ({pallets.filter((p) => p.location).length})
          </button>
          <button
            onClick={() => setStatusFilter('UNLOADED')}
            className={cn(
              'px-3 py-1.5 rounded-md transition-colors',
              statusFilter === 'UNLOADED'
                ? 'bg-surface text-charcoal font-semibold shadow-xs'
                : 'text-text-secondary hover:text-charcoal'
            )}
          >
            Unloaded ({pallets.filter((p) => !p.location).length})
          </button>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-surface rounded-xl border border-border shadow-card overflow-hidden">
        {palletsQuery.isLoading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-charcoal-400 animate-spin mx-auto" />
            <p className="text-xs text-text-secondary font-medium">Loading pallet catalog...</p>
          </div>
        ) : palletsQuery.isError ? (
          <div className="p-8 text-center text-red-600 space-y-2">
            <AlertCircle className="w-8 h-8 mx-auto" />
            <p className="text-sm font-semibold">Failed to load pallet inventory</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs" aria-label="Warehouse Pallet Inventory">
              <thead className="bg-canvas border-b border-border text-charcoal-500 font-mono uppercase text-[11px]">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Pallet ID</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Barcode</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Product Name</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Quantity</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Current Location</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Loaded Timestamp</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-sans">
                {filteredPallets.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-12 text-center text-text-secondary">
                      No pallets match your filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredPallets.map((pallet) => {
                    const isStored = Boolean(pallet.location);
                    return (
                      <tr key={pallet.id} className="hover:bg-canvas/60 transition-colors">
                        {/* Pallet Number */}
                        <td className="px-5 py-3.5 font-mono font-bold text-charcoal">
                          <div className="flex items-center gap-2">
                            <span className="p-1 rounded bg-canvas border border-border text-charcoal-600">
                              <Boxes className="w-3.5 h-3.5" />
                            </span>
                            <span>{pallet.pallet_number}</span>
                          </div>
                        </td>

                        {/* Barcode */}
                        <td className="px-5 py-3.5 font-mono text-charcoal-600">
                          <div className="flex items-center gap-1.5">
                            <QrCode className="w-3.5 h-3.5 text-charcoal-400" />
                            <span>{pallet.barcode}</span>
                          </div>
                        </td>

                        {/* Product Name */}
                        <td className="px-5 py-3.5 font-medium text-charcoal max-w-[200px] truncate">
                          {pallet.product_name}
                        </td>

                        {/* Quantity */}
                        <td className="px-5 py-3.5 font-mono font-semibold text-charcoal">
                          {pallet.quantity} units
                        </td>

                        {/* Location */}
                        <td className="px-5 py-3.5">
                          {isStored ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono font-bold text-xs bg-emerald-100 text-emerald-800 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                              {pallet.location}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded font-mono text-xs bg-canvas text-charcoal-400 border border-border">
                              Unloaded
                            </span>
                          )}
                        </td>

                        {/* Timestamp */}
                        <td className="px-5 py-3.5 font-mono text-charcoal-500 text-[11px]">
                          {pallet.loaded_at ? new Date(pallet.loaded_at).toLocaleString() : '--'}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => setInspectedPallet(pallet)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-charcoal-600 hover:text-charcoal bg-canvas hover:bg-surface border border-border transition-colors"
                              title="Inspect pallet details"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Inspect</span>
                            </button>

                            {canMutate && isStored && (
                              <button
                                onClick={() => handleOpenUnload(pallet)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-red-700 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors"
                                title="Unload pallet from warehouse"
                              >
                                <ArrowUpFromLine className="w-3.5 h-3.5" />
                                <span>Unload</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pallet Detail Modal */}
      {inspectedPallet && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-md w-full p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-canvas border border-border flex items-center justify-center text-charcoal">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-display font-semibold text-charcoal">
                    Pallet Inspection
                  </h3>
                  <span className="text-xs font-mono text-text-secondary">
                    #{inspectedPallet.pallet_number}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setInspectedPallet(null)}
                className="p-1 rounded-md text-charcoal-400 hover:text-charcoal transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-text-secondary">Barcode ID:</span>
                <span className="font-mono font-semibold text-charcoal">{inspectedPallet.barcode}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-text-secondary">Product Name:</span>
                <span className="font-semibold text-charcoal text-right">{inspectedPallet.product_name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-text-secondary">Package Quantity:</span>
                <span className="font-mono font-bold text-charcoal">{inspectedPallet.quantity} units</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-text-secondary">Storage Location:</span>
                <span className="font-mono font-bold text-emerald-800">
                  {inspectedPallet.location ? `Rack ${inspectedPallet.location}` : 'Unloaded'}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-border/50">
                <span className="text-text-secondary">Loaded At:</span>
                <span className="font-mono text-charcoal-500">
                  {inspectedPallet.loaded_at ? new Date(inspectedPallet.loaded_at).toLocaleString() : '--'}
                </span>
              </div>
              {inspectedPallet.unloaded_at && (
                <div className="flex justify-between py-1.5 border-b border-border/50">
                  <span className="text-text-secondary">Unloaded At:</span>
                  <span className="font-mono text-charcoal-500">
                    {new Date(inspectedPallet.unloaded_at).toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setInspectedPallet(null)}
                className="px-4 py-2 rounded-lg bg-canvas hover:bg-surface border border-border text-xs font-semibold text-charcoal transition-colors"
              >
                Close
              </button>
              {canMutate && inspectedPallet.location && (
                <button
                  onClick={() => {
                    const p = inspectedPallet;
                    setInspectedPallet(null);
                    handleOpenUnload(p);
                  }}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                  <span>Unload Pallet</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Unload Confirmation Dialog */}
      <UnloadPalletDialog
        open={unloadDialogOpen}
        onOpenChange={setUnloadDialogOpen}
        locationCode={targetLocationCode}
        pallet={targetPallet}
      />
    </div>
  );
};
