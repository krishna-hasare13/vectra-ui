import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from './auth-context';
import { BrandLogo } from '@/components/shared/brand-logo';

const loginSchema = z.object({
  username: z.string().min(1, 'Username is required'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const from = (location.state as any)?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: '',
      password: '',
    },
  });

  if (isAuthenticated) {
    return <Navigate to={from} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setErrorMessage(null);
    try {
      await login(values);
      navigate(from, { replace: true });
    } catch (err: any) {
      setErrorMessage(err.message || 'Invalid username or password. Please try again.');
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row bg-surface">
      {/* =================================================================== */}
      {/* Left Panel: Enterprise Brand & Architecture Linework               */}
      {/* =================================================================== */}
      <div className="relative w-full md:w-1/2 lg:w-5/12 bg-charcoal text-white p-8 md:p-12 flex flex-col justify-between overflow-hidden select-none">
        {/* Subtle Architectural Linework Graphic (SVG) */}
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="warehouse-grid" width="48" height="48" patternUnits="userSpaceOnUse">
                <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#FFFFFF" strokeWidth="0.75" strokeDasharray="2 4" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#warehouse-grid)" />
            {/* Directional Vector Guide Lines */}
            <line x1="20%" y1="10%" x2="80%" y2="70%" stroke="#FFFFFF" strokeWidth="1" strokeDasharray="6 8" />
            <line x1="10%" y1="60%" x2="70%" y2="90%" stroke="#102A56" strokeWidth="1.5" />
            <circle cx="80%" cy="70%" r="4" fill="#FFFFFF" />
            <circle cx="20%" cy="10%" r="3" fill="#FFFFFF" />
          </svg>
        </div>

        {/* Top Brand Logo */}
        <div className="relative z-10">
          <BrandLogo size="lg" theme="dark" showTagline />
        </div>

        {/* Brand Mission & Positioning */}
        <div className="relative z-10 my-12 md:my-auto space-y-4 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-charcoal-800 border border-charcoal-700 text-xs font-mono text-charcoal-300">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>ENTERPRISE WAREHOUSE OS</span>
          </div>

          <h2 className="text-3xl md:text-4xl font-display font-semibold tracking-tight leading-tight text-white">
            Autonomous coordination. Mathematical precision.
          </h2>

          <p className="text-sm md:text-base text-charcoal-300 leading-relaxed font-body">
            VECTRA coordinates warehouse inventory, shuttle navigation, and transactional movements with strict transactional guarantees.
          </p>
        </div>

        {/* Bottom Technical Specifications */}
        <div className="relative z-10 pt-6 border-t border-charcoal-800 flex items-center justify-between text-xs text-charcoal-400 font-mono">
          <span>SPEC 5.2 / IIT BOMBAY</span>
          <span>SYSTEM ONLINE</span>
        </div>
      </div>

      {/* =================================================================== */}
      {/* Right Panel: Login Credentials Form                                */}
      {/* =================================================================== */}
      <div className="flex-1 bg-surface p-8 md:p-16 flex items-center justify-center">
        <div className="w-full max-w-sm space-y-8">
          <div>
            <h1 className="text-2xl md:text-3xl font-display font-bold tracking-tight text-charcoal">
              Welcome back
            </h1>
            <p className="text-sm text-text-secondary mt-1.5 font-body">
              Sign in to your VECTRA workspace.
            </p>
          </div>

          {/* Error Alert */}
          {errorMessage && (
            <div
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-2.5 animate-in fade-in"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
              <span className="leading-snug">{errorMessage}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {/* Username Field */}
            <div className="space-y-1.5">
              <label
                htmlFor="username"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600"
              >
                Username
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-charcoal-400">
                  <User className="w-4 h-4" />
                </div>
                <input
                  id="username"
                  type="text"
                  autoComplete="username"
                  disabled={isSubmitting}
                  {...register('username')}
                  className="w-full pl-9 pr-3.5 py-2.5 bg-canvas border border-border rounded-lg text-sm text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-navy focus:border-transparent transition-all"
                  placeholder="Enter username"
                />
              </div>
              {errors.username && (
                <p className="text-xs text-red-600 font-medium">{errors.username.message}</p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-charcoal-600"
              >
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-charcoal-400">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  disabled={isSubmitting}
                  {...register('password')}
                  className="w-full pl-9 pr-10 py-2.5 bg-canvas border border-border rounded-lg text-sm text-charcoal placeholder:text-charcoal-400 focus:outline-none focus:ring-2 focus:ring-navy focus:border-transparent transition-all"
                  placeholder="Enter password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-charcoal-400 hover:text-charcoal transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 font-medium">{errors.password.message}</p>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-navy focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Signing in...</span>
                </>
              ) : (
                <>
                  <span>Sign in</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Footer Notice */}
          <div className="pt-4 text-center">
            <p className="text-xs text-charcoal-400">
              VECTRA Enterprise Platform &bull; Role-Based Authorization Enforced
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
