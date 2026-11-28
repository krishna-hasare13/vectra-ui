import React from 'react';
import { Boxes, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const InventoryPage: React.FC = () => {
  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
          Pallet Inventory
        </h1>
        <p className="text-sm text-text-secondary mt-1">
          Active storage tracking, product quantities and barcode verification.
        </p>
      </div>

      <div className="bg-surface rounded-xl border border-border p-8 shadow-card text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-canvas border border-border mx-auto flex items-center justify-center text-navy">
          <Boxes className="w-6 h-6" />
        </div>
        <div className="max-w-md mx-auto space-y-2">
          <h2 className="text-lg font-display font-semibold text-charcoal">
            Inventory Management System
          </h2>
          <p className="text-sm text-text-secondary">
            The searchable pallet inventory data table with sorting, barcode lookup, and historical movement audits will be integrated in Phase 7.
          </p>
        </div>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold transition-colors"
          >
            <span>Return to overview</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
