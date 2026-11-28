import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { X, ArrowDownToLine, Loader2, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { queryClient, queryKeys } from '@/lib/query-client';
import { parseAPIError } from '@/lib/error-parser';
import { StorageLocation } from '@/types/api';

const loadSchema = z.object({
  pallet_number: z.string().trim().min(1, 'Pallet number is required').max(50, 'Max 50 characters'),
  barcode: z.string().trim().min(1, 'Barcode is required').max(100, 'Max 100 characters'),
  product_name: z.string().trim().min(1, 'Product name is required').max(200, 'Max 200 characters'),
  quantity: z
    .number({ invalid_type_error: 'Quantity must be a valid number' })
    .int('Quantity must be an integer')
    .min(1, 'Quantity must be at least 1'),
  destination: z
    .string()
    .trim()
    .min(1, 'Destination is required')
    .refine((val) => val !== 'A1', {
      message: 'A1 is a transfer point and cannot be used as storage destination',
    }),
});

type LoadFormValues = z.infer<typeof loadSchema>;

interface LoadPalletDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preselectedDestination?: string | null;
  locations: StorageLocation[];
}

export const LoadPalletDialog: React.FC<LoadPalletDialogProps> = ({
  open,
  onOpenChange,
  preselectedDestination,
  locations,
}) => {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Filter available free locations (excluding transfer point A1 and occupied slots)
  const freeLocations = locations.filter(
    (loc) => !loc.is_transfer_point && loc.code !== 'A1' && loc.status === 'FREE' && loc.pallet === null
  );

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoadFormValues>({
    resolver: zodResolver(loadSchema),
    defaultValues: {
      pallet_number: '',
      barcode: '',
      product_name: '',
      quantity: 1,
      destination: preselectedDestination || (freeLocations[0]?.code ?? ''),
    },
  });

  useEffect(() => {
    if (open) {
      setErrorMessage(null);
      if (preselectedDestination && preselectedDestination !== 'A1') {
        setValue('destination', preselectedDestination);
      } else if (freeLocations.length > 0) {
        setValue('destination', freeLocations[0].code);
      }
    }
  }, [open, preselectedDestination, freeLocations, setValue]);

  if (!open) return null;

  const onSubmit = async (values: LoadFormValues) => {
    setErrorMessage(null);
    try {
      await api.post('/api/v1/warehouse/load/', values);
      toast.success(`Pallet ${values.pallet_number} loaded into slot ${values.destination}.`);

      // Invalidate relevant queries immediately
      queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.locations() });
      queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.pallets() });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.summary() });
      queryClient.invalidateQueries({ queryKey: queryKeys.analytics.history() });

      reset();
      onOpenChange(false);
    } catch (err) {
      const parsed = parseAPIError(err);
      setErrorMessage(parsed.message);
      // Refresh locations query if destination was occupied in parallel session
      if (parsed.status === 409) {
        queryClient.invalidateQueries({ queryKey: queryKeys.warehouse.locations() });
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="load-pallet-title"
    >
      <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-md w-full p-6 space-y-6 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-navy/10 text-navy border border-navy/20">
              <ArrowDownToLine className="w-5 h-5" />
            </div>
            <div>
              <h2 id="load-pallet-title" className="text-lg font-display font-bold text-charcoal">
                Load Pallet into Storage
              </h2>
              <p className="text-xs text-text-secondary">
                Assign an incoming pallet through transfer point A1.
              </p>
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

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            <span className="leading-relaxed">{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {/* Destination Selection */}
          <div className="space-y-1">
            <label htmlFor="destination" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600">
              Destination Location
            </label>
            {freeLocations.length === 0 ? (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                Warehouse is at 100% capacity. No free storage locations available.
              </div>
            ) : (
              <select
                id="destination"
                disabled={isSubmitting}
                {...register('destination')}
                className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-sm font-mono font-semibold text-charcoal focus:outline-none focus:ring-2 focus:ring-navy"
              >
                {freeLocations.map((loc) => (
                  <option key={loc.code} value={loc.code}>
                    {loc.code} (Row {loc.row}, Col {loc.column})
                  </option>
                ))}
              </select>
            )}
            {errors.destination && (
              <p className="text-xs text-red-600 font-medium">{errors.destination.message}</p>
            )}
          </div>

          {/* Pallet Number */}
          <div className="space-y-1">
            <label htmlFor="pallet_number" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600">
              Pallet Number
            </label>
            <input
              id="pallet_number"
              type="text"
              placeholder="e.g. PLT-DEMO-020"
              disabled={isSubmitting}
              {...register('pallet_number')}
              className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-sm font-mono text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-navy"
            />
            {errors.pallet_number && (
              <p className="text-xs text-red-600 font-medium">{errors.pallet_number.message}</p>
            )}
          </div>

          {/* Barcode */}
          <div className="space-y-1">
            <label htmlFor="barcode" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600">
              Barcode (String with leading zeros)
            </label>
            <input
              id="barcode"
              type="text"
              placeholder="e.g. BC-DEMO-020"
              disabled={isSubmitting}
              {...register('barcode')}
              className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-sm font-mono text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-navy"
            />
            {errors.barcode && (
              <p className="text-xs text-red-600 font-medium">{errors.barcode.message}</p>
            )}
          </div>

          {/* Product Name */}
          <div className="space-y-1">
            <label htmlFor="product_name" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600">
              Product Name
            </label>
            <input
              id="product_name"
              type="text"
              placeholder="e.g. Optical Transceiver Modules"
              disabled={isSubmitting}
              {...register('product_name')}
              className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-sm text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-navy"
            />
            {errors.product_name && (
              <p className="text-xs text-red-600 font-medium">{errors.product_name.message}</p>
            )}
          </div>

          {/* Quantity */}
          <div className="space-y-1">
            <label htmlFor="quantity" className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600">
              Quantity
            </label>
            <input
              id="quantity"
              type="number"
              min="1"
              placeholder="e.g. 50"
              disabled={isSubmitting}
              {...register('quantity', { valueAsNumber: true })}
              className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-sm font-mono text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-navy"
            />
            {errors.quantity && (
              <p className="text-xs text-red-600 font-medium">{errors.quantity.message}</p>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
              className="px-4 py-2 rounded-lg border border-border text-xs font-semibold text-charcoal hover:bg-canvas transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || freeLocations.length === 0}
              className="px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Loading...</span>
                </>
              ) : (
                <>
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span>Execute Load</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
