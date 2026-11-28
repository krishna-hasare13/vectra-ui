import React from 'react';
import { ArrowLeftRight, CheckCircle2, Package } from 'lucide-react';
import { StorageLocation } from '@/types/api';
import { cn } from '@/lib/utils';

interface WarehouseGridProps {
  locations: StorageLocation[];
  onSelectLocation: (location: StorageLocation) => void;
  selectedLocationCode?: string | null;
  className?: string;
}

const COLUMNS = ['A', 'B', 'C', 'D', 'E'];
const ROWS = [1, 2, 3, 4, 5];

export const WarehouseGrid: React.FC<WarehouseGridProps> = ({
  locations,
  onSelectLocation,
  selectedLocationCode,
  className,
}) => {
  // Map code -> location for O(1) lookup
  const locationMap = React.useMemo(() => {
    const map = new Map<string, StorageLocation>();
    locations.forEach((loc) => map.set(loc.code, loc));
    return map;
  }, [locations]);

  return (
    <div className={cn('space-y-4', className)}>
      {/* Legend Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-text-secondary bg-surface p-3.5 rounded-lg border border-border">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-charcoal">Grid Legend:</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-warehouse-transfer border border-warehouse-transferBorder inline-flex items-center justify-center text-[9px] font-mono text-warehouse-transferText">
              &bull;
            </span>
            <span>A1 Transfer Point</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-warehouse-free border border-warehouse-freeBorder inline-flex items-center justify-center text-[9px] font-mono text-warehouse-freeText">
              &bull;
            </span>
            <span>Free Storage (24 max)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3.5 h-3.5 rounded bg-warehouse-occupied border border-warehouse-occupiedBorder inline-flex items-center justify-center text-[9px] font-mono text-warehouse-occupiedText">
              &bull;
            </span>
            <span>Occupied Storage</span>
          </div>
        </div>
      </div>

      {/* Grid Container */}
      <div className="bg-surface rounded-xl border border-border p-4 sm:p-6 shadow-card overflow-x-auto">
        <div className="min-w-[340px]">
          {/* Column Headers (A, B, C, D, E) */}
          <div className="grid grid-cols-6 gap-2 sm:gap-3 text-center mb-2 font-mono font-semibold text-xs text-charcoal-400">
            <div className="flex items-center justify-center text-[10px] text-charcoal-300">
              R \ C
            </div>
            {COLUMNS.map((col) => (
              <div key={col} className="py-1">
                COL {col}
              </div>
            ))}
          </div>

          {/* Grid Rows (1 to 5) */}
          <div className="space-y-2 sm:space-y-3">
            {ROWS.map((row) => (
              <div key={row} className="grid grid-cols-6 gap-2 sm:gap-3 items-stretch">
                {/* Row Header */}
                <div className="flex items-center justify-center font-mono font-semibold text-xs text-charcoal-400">
                  ROW {row}
                </div>

                {/* 5 Columns in this Row */}
                {COLUMNS.map((col) => {
                  const code = `${col}${row}`;
                  const loc = locationMap.get(code);

                  const isSelected = selectedLocationCode === code;
                  const isTransfer = code === 'A1' || loc?.is_transfer_point;
                  const isOccupied = loc?.status === 'OCCUPIED' || (loc?.pallet !== null && !isTransfer);
                  const isFree = !isTransfer && !isOccupied;

                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => loc && onSelectLocation(loc)}
                      aria-label={`Location ${code}: ${
                        isTransfer ? 'Transfer Point' : isOccupied ? 'Occupied' : 'Free'
                      }${loc?.pallet ? ` (Pallet ${loc.pallet.pallet_number})` : ''}`}
                      className={cn(
                        'group relative flex flex-col justify-between p-2 sm:p-2.5 rounded-lg border text-left transition-all duration-150 select-none min-h-[64px] sm:min-h-[72px]',
                        'focus:outline-none focus:ring-2 focus:ring-navy focus:ring-offset-2',
                        // Transfer Point A1 Styling
                        isTransfer && [
                          'bg-warehouse-transfer border-warehouse-transferBorder text-warehouse-transferText',
                          'hover:bg-charcoal-200 hover:border-charcoal-400',
                        ],
                        // Occupied Location Styling
                        isOccupied && [
                          'bg-warehouse-occupied border-warehouse-occupiedBorder text-warehouse-occupiedText',
                          'hover:brightness-95 hover:border-red-300',
                        ],
                        // Free Location Styling
                        isFree && [
                          'bg-warehouse-free border-warehouse-freeBorder text-warehouse-freeText',
                          'hover:brightness-95 hover:border-emerald-300',
                        ],
                        // Selected Border Ring
                        isSelected && 'ring-2 ring-navy ring-offset-2 border-navy font-bold'
                      )}
                    >
                      {/* Top Coordinate & Mini Icon */}
                      <div className="flex items-center justify-between w-full">
                        <span className="font-mono text-xs sm:text-sm font-semibold tracking-wide">
                          {code}
                        </span>
                        {isTransfer ? (
                          <ArrowLeftRight className="w-3.5 h-3.5 opacity-70 shrink-0" />
                        ) : isOccupied ? (
                          <Package className="w-3.5 h-3.5 opacity-70 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 opacity-70 shrink-0" />
                        )}
                      </div>

                      {/* Bottom Status / Pallet Identifier */}
                      <div className="mt-1 w-full truncate">
                        {isTransfer ? (
                          <span className="text-[10px] font-semibold tracking-wider uppercase block">
                            TRANSFER
                          </span>
                        ) : isOccupied ? (
                          <span className="font-mono text-[10px] font-medium truncate block" title={loc?.pallet?.pallet_number}>
                            {loc?.pallet?.pallet_number || 'OCCUPIED'}
                          </span>
                        ) : (
                          <span className="text-[10px] font-medium tracking-wide uppercase opacity-80 block">
                            FREE
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
