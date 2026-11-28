import React from 'react';
import { X, ArrowLeftRight, CheckCircle2, ArrowDownToLine, ArrowUpFromLine, Calendar } from 'lucide-react';
import { StorageLocation } from '@/types/api';
import { useAuth } from '@/features/auth/use-auth';
import { cn } from '@/lib/utils';

interface LocationDetailDialogProps {
  location: StorageLocation | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onLoadClick: (locationCode: string) => void;
  onUnloadClick: (location: StorageLocation) => void;
}

export const LocationDetailDialog: React.FC<LocationDetailDialogProps> = ({
  location,
  open,
  onOpenChange,
  onLoadClick,
  onUnloadClick,
}) => {
  const { role } = useAuth();
  const canMutate = role === 'Admin' || role === 'Technician';

  if (!open || !location) return null;

  const isTransfer = location.is_transfer_point || location.code === 'A1';
  const isOccupied = location.status === 'OCCUPIED' || (location.pallet !== null && !isTransfer);
  const isFree = !isTransfer && !isOccupied;
  const pallet = location.pallet;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="location-dialog-title"
    >
      <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-md w-full p-6 space-y-6 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-base border',
                isTransfer && 'bg-warehouse-transfer border-warehouse-transferBorder text-warehouse-transferText',
                isOccupied && 'bg-warehouse-occupied border-warehouse-occupiedBorder text-warehouse-occupiedText',
                isFree && 'bg-warehouse-free border-warehouse-freeBorder text-warehouse-freeText'
              )}
            >
              {location.code}
            </div>
            <div>
              <h2 id="location-dialog-title" className="text-lg font-display font-bold text-charcoal">
                Location {location.code}
              </h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span
                  className={cn(
                    'text-[10px] font-semibold tracking-wider uppercase px-2 py-0.5 rounded-full border',
                    isTransfer && 'bg-warehouse-transfer border-warehouse-transferBorder text-warehouse-transferText',
                    isOccupied && 'bg-warehouse-occupied border-warehouse-occupiedBorder text-warehouse-occupiedText',
                    isFree && 'bg-warehouse-free border-warehouse-freeBorder text-warehouse-freeText'
                  )}
                >
                  {isTransfer ? 'Transfer Point' : isOccupied ? 'Occupied' : 'Free Slot'}
                </span>
                <span className="text-xs text-text-secondary font-mono">
                  (Row {location.row}, Col {location.column})
                </span>
              </div>
            </div>
          </div>

          <button
            onClick={() => onOpenChange(false)}
            className="p-1 rounded-md text-charcoal-400 hover:text-charcoal hover:bg-canvas transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content based on state */}
        {isTransfer ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-canvas border border-border space-y-2 text-sm text-text-secondary">
              <div className="flex items-center gap-2 font-medium text-charcoal">
                <ArrowLeftRight className="w-4 h-4 text-navy" />
                <span>Primary Ingress & Egress Node</span>
              </div>
              <p className="text-xs leading-relaxed">
                Coordinate <strong>A1</strong> is designated exclusively as the transient transfer point for autonomous shuttle handoffs.
              </p>
              <p className="text-xs leading-relaxed text-charcoal-500">
                It does not hold persistent pallets and is strictly excluded from storage capacity (24 total storage locations).
              </p>
            </div>
          </div>
        ) : isOccupied && pallet ? (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-canvas border border-border space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-semibold text-charcoal-400 uppercase tracking-wider">Product</span>
                  <div className="text-base font-semibold text-charcoal mt-0.5">{pallet.product_name}</div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-charcoal-400 uppercase tracking-wider">Quantity</span>
                  <div className="text-base font-mono font-bold text-charcoal mt-0.5 tabular-nums">
                    {pallet.quantity} units
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border/60 text-xs">
                <div>
                  <span className="text-charcoal-400 font-medium block">Pallet ID</span>
                  <span className="font-mono font-semibold text-charcoal mt-0.5 block">{pallet.pallet_number}</span>
                </div>
                <div>
                  <span className="text-charcoal-400 font-medium block">Barcode</span>
                  <span className="font-mono font-semibold text-charcoal mt-0.5 block">{pallet.barcode}</span>
                </div>
              </div>

              {pallet.loaded_at && (
                <div className="pt-2 border-t border-border/60 text-xs flex items-center gap-1.5 text-text-secondary">
                  <Calendar className="w-3.5 h-3.5 text-charcoal-400 shrink-0" />
                  <span>Loaded: {new Date(pallet.loaded_at).toLocaleString()}</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-lg bg-warehouse-free/40 border border-warehouse-freeBorder space-y-2 text-sm text-warehouse-freeText">
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Available for Pallet Storage</span>
              </div>
              <p className="text-xs text-charcoal-600 leading-relaxed">
                Location <strong>{location.code}</strong> is currently empty and verified ready for incoming pallet assignment.
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-charcoal hover:bg-canvas transition-colors"
          >
            Close
          </button>

          {canMutate && !isTransfer && (
            <>
              {isFree ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onLoadClick(location.code);
                  }}
                  className="px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span>Load Pallet Here</span>
                </button>
              ) : isOccupied ? (
                <button
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onUnloadClick(location);
                  }}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                  <span>Unload Pallet</span>
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
