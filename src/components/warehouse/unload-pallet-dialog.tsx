import React, { useState } from 'react';
import { X, ArrowUpFromLine, Loader2, AlertCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { queryClient, queryKeys } from '@/lib/query-client';
import { parseAPIError } from '@/lib/error-parser';

interface UnloadPalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  locationCode: string;
  pallet: {
    id: number;
    pallet_number: string;
    product_name: string;
    quantity: number;
  } | null;
}

export const UnloadPalletDialog: React.FC<UnloadPalletDialogProps> = ({
  open,
  onOpenChange,
  locationCode,
  pallet,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!open || !pallet) return null;

  const handleUnload = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await api.post('/api/v1/warehouse/unload/', {
        location: locationCode,
        pallet_id: pallet.id,
      });

      toast.success(`Pallet ${pallet.pallet_number} unloaded successfully from ${locationCode}.`);

      // Invalidate queries across application
      queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.locations() });
      queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.pallets() });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.summary() });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.history() });

      onOpenChange(false);
    } catch (err) {
      const parsed = parseAPIError(err);
      setErrorMessage(parsed.message);
      // Invalidate if conflict or stale pallet
      if (parsed.status === 409 || parsed.status === 404) {
        queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.locations() });
        queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.pallets() });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unload-pallet-title"
    >
      <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-md w-full p-6 space-y-6 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-red-50 text-red-700 border border-red-200">
              <ArrowUpFromLine className="w-5 h-5" />
            </div>
            <div>
              <h2 id="unload-pallet-title" className="text-lg font-display font-bold text-charcoal">
                Confirm Pallet Unload
              </h2>
              <p className="text-xs text-text-secondary">
                Return inventory through transfer point A1.
              </p>
            </div>
          </div>

          <button
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="p-1 rounded-md text-charcoal-400 hover:text-charcoal hover:bg-canvas transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {/* Pallet Information Summary */}
        <div className="p-4 rounded-lg bg-canvas border border-border space-y-2.5 text-sm">
          <div className="flex justify-between items-center text-xs">
            <span className="text-charcoal-400 uppercase font-semibold">Location</span>
            <span className="font-mono font-bold text-charcoal text-sm">{locationCode}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-charcoal-400 uppercase font-semibold">Pallet Number</span>
            <span className="font-mono font-semibold text-charcoal">{pallet.pallet_number}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-charcoal-400 uppercase font-semibold">Product</span>
            <span className="font-medium text-charcoal truncate max-w-[200px]">{pallet.product_name}</span>
          </div>
          <div className="flex justify-between items-center text-xs">
            <span className="text-charcoal-400 uppercase font-semibold">Quantity</span>
            <span className="font-mono font-bold text-charcoal">{pallet.quantity} units</span>
          </div>
        </div>

        {/* Warning Explanation */}
        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
          <span className="leading-relaxed">
            Unloading will move this pallet from location <strong>{locationCode}</strong> back through transfer point <strong>A1</strong> and mark it as unloaded in the audit log. The slot will become available for new storage immediately.
          </span>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-border">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-charcoal hover:bg-canvas transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleUnload}
            className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Unloading...</span>
              </>
            ) : (
              <>
                <ArrowUpFromLine className="w-3.5 h-3.5" />
                <span>Confirm Unload</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
