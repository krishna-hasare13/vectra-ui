import React from 'react';
import { HelpCircle, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="bg-surface rounded-xl border border-border p-8 shadow-card max-w-md w-full text-center space-y-4">
        <div className="w-12 h-12 rounded-xl bg-canvas border border-border mx-auto flex items-center justify-center text-charcoal-500">
          <HelpCircle className="w-6 h-6" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-2xl font-display font-bold text-charcoal">
            Page Not Found
          </h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            The requested warehouse page or route does not exist.
          </p>
        </div>
        <div className="pt-2">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
