import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import {
  Users,
  UserPlus,
  Shield,
  KeyRound,
  UserCheck,
  UserX,
  X,
  Loader2,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  Edit2,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { queryClient, queryKeys } from '@/lib/query-client';
import { useAuth } from '@/features/auth/use-auth';
import { parseAPIError } from '@/lib/error-parser';
import { ManagedUser } from '@/types/api';
import { cn } from '@/lib/utils';

// ============================================================================
// Schemas
// ============================================================================
const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(150, 'Max 150 characters')
    .regex(/^[\w.@+-]+$/, 'Letters, digits and @/./+/-/_ only'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long'),
  role: z.enum(['Auditor', 'Technician'], {
    errorMap: () => ({ message: 'Only Auditor and Technician roles can be provisioned' }),
  }),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;

const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirm_password: z.string().min(8, 'Confirm password must match'),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: 'Passwords do not match',
    path: ['confirm_password'],
  });

type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export const UsersPage: React.FC = () => {
  const { user: currentUser } = useAuth();

  // 1. Fetch Users Query (Poll every 3 seconds for cross-session sync)
  const usersQuery = useQuery({
    queryKey: queryKeys.users.all(),
    queryFn: async () => {
      const resp = await api.get<ManagedUser[]>('/api/v1/users/');
      return resp.data;
    },
    refetchInterval: 3000,
  });

  const users = usersQuery.data || [];

  // Modal States
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [editRoleUser, setEditRoleUser] = useState<ManagedUser | null>(null);
  const [newSelectedRole, setNewSelectedRole] = useState<'Auditor' | 'Technician'>('Technician');
  const [isUpdatingRole, setIsUpdatingRole] = useState(false);

  const [resetPasswordUser, setResetPasswordUser] = useState<ManagedUser | null>(null);
  const [toggleActiveUser, setToggleActiveUser] = useState<ManagedUser | null>(null);
  const [isTogglingActive, setIsTogglingActive] = useState(false);

  // Form hooks
  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      username: '',
      password: '',
      role: 'Technician',
    },
  });

  const resetForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: '',
      confirm_password: '',
    },
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createErrorMessage, setCreateErrorMessage] = useState<string | null>(null);
  const [resetErrorMessage, setResetErrorMessage] = useState<string | null>(null);

  // ============================================================================
  // Handlers
  // ============================================================================

  // 1. Create User
  const handleCreateUser = async (values: CreateUserFormValues) => {
    setCreateErrorMessage(null);
    try {
      await api.post('/api/v1/users/', values);
      toast.success(`User ${values.username} created with ${values.role} role.`);
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
      createForm.reset();
      setCreateDialogOpen(false);
    } catch (err) {
      const parsed = parseAPIError(err);
      setCreateErrorMessage(parsed.message);
    }
  };

  // 2. Edit User Role
  const handleSaveRole = async () => {
    if (!editRoleUser) return;
    setIsUpdatingRole(true);
    try {
      await api.patch(`/api/v1/users/${editRoleUser.id}/`, {
        role: newSelectedRole,
      });
      toast.success(`User ${editRoleUser.username} role updated to ${newSelectedRole}.`);
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
      setEditRoleUser(null);
    } catch (err) {
      const parsed = parseAPIError(err);
      toast.error(parsed.message);
    } finally {
      setIsUpdatingRole(false);
    }
  };

  // 3. Toggle Deactivate / Reactivate
  const handleConfirmToggleActive = async () => {
    if (!toggleActiveUser) return;
    setIsTogglingActive(true);
    const targetStatus = !toggleActiveUser.is_active;

    try {
      await api.patch(`/api/v1/users/${toggleActiveUser.id}/`, {
        is_active: targetStatus,
      });
      toast.success(
        `User ${toggleActiveUser.username} ${targetStatus ? 'reactivated' : 'deactivated'} successfully.`
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
      setToggleActiveUser(null);
    } catch (err) {
      const parsed = parseAPIError(err);
      toast.error(parsed.message);
    } finally {
      setIsTogglingActive(false);
    }
  };

  // 4. Reset Password
  const handleResetPassword = async (values: ResetPasswordFormValues) => {
    if (!resetPasswordUser) return;
    setResetErrorMessage(null);

    try {
      await api.post(`/api/v1/users/${resetPasswordUser.id}/reset-password/`, {
        password: values.password,
      });
      toast.success(`Password for ${resetPasswordUser.username} reset. Active sessions invalidated.`);
      resetForm.reset();
      setResetPasswordUser(null);
    } catch (err) {
      const parsed = parseAPIError(err);
      setResetErrorMessage(parsed.message);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-display font-bold text-charcoal tracking-tight">
            User Management & RBAC
          </h1>
          <p className="text-sm text-text-secondary mt-1">
            Provision user accounts, reassign operational roles, deactivate access, and reset credentials.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-charcoal-400 bg-surface px-3 py-1.5 rounded-md border border-border w-fit shadow-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SYNC: 3s ACTIVE</span>
          </div>

          <button
            onClick={() => {
              setCreateErrorMessage(null);
              createForm.reset();
              setCreateDialogOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold shadow-xs transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            <span>Create User</span>
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-surface rounded-xl border border-border shadow-card overflow-hidden">
        <div className="p-5 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-navy" />
            <h3 className="text-base font-display font-semibold text-charcoal">
              Active Registered Accounts
            </h3>
          </div>
          <span className="text-xs text-text-secondary font-mono">
            {users.length} accounts configured
          </span>
        </div>

        {usersQuery.isLoading ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-charcoal-400 animate-spin mx-auto" />
            <p className="text-xs text-text-secondary font-medium">Loading user directory...</p>
          </div>
        ) : usersQuery.isError ? (
          <div className="p-8 text-center text-red-600 space-y-2">
            <AlertCircle className="w-8 h-8 mx-auto" />
            <p className="text-sm font-semibold">Failed to load user accounts</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs" aria-label="System Users">
              <thead className="bg-canvas border-b border-border text-charcoal-500 font-mono uppercase text-[11px]">
                <tr>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Username</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Assigned Role</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Status</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Date Provisioned</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border font-sans">
                {users.map((u) => {
                  const isAdmin = u.role === 'Admin';
                  const isSelf = currentUser?.id === u.id;

                  return (
                    <tr key={u.id} className="hover:bg-canvas/60 transition-colors">
                      {/* Username */}
                      <td className="px-5 py-3.5 font-semibold text-charcoal font-mono">
                        <div className="flex items-center gap-2">
                          <span className="p-1 rounded bg-canvas border border-border text-charcoal-600">
                            <Shield className="w-3.5 h-3.5" />
                          </span>
                          <span>{u.username}</span>
                          {isSelf && (
                            <span className="text-[10px] font-sans px-1.5 py-0.2 rounded bg-navy-50 text-navy font-bold border border-navy-200">
                              You
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-5 py-3.5">
                        <span
                          className={cn(
                            'inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase',
                            u.role === 'Admin' && 'bg-purple-100 text-purple-800 border border-purple-200',
                            u.role === 'Auditor' && 'bg-blue-100 text-blue-800 border border-blue-200',
                            u.role === 'Technician' && 'bg-amber-100 text-amber-800 border border-amber-200'
                          )}
                        >
                          {u.role}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="px-5 py-3.5">
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                            <span className="w-2 h-2 rounded-full bg-emerald-500" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-charcoal-400 font-medium">
                            <span className="w-2 h-2 rounded-full bg-slate-300" />
                            Deactivated
                          </span>
                        )}
                      </td>

                      {/* Date Joined */}
                      <td className="px-5 py-3.5 font-mono text-charcoal-500 text-[11px]">
                        {u.date_joined ? new Date(u.date_joined).toLocaleDateString() : '--'}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {/* Edit Role Button (Auditor/Technician only) */}
                          {!isAdmin && (
                            <button
                              onClick={() => {
                                setEditRoleUser(u);
                                setNewSelectedRole(u.role === 'Auditor' ? 'Auditor' : 'Technician');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-charcoal-600 hover:text-charcoal bg-canvas hover:bg-surface border border-border transition-colors"
                              title="Edit user role"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Role</span>
                            </button>
                          )}

                          {/* Reset Password Button */}
                          <button
                            onClick={() => {
                              setResetPasswordUser(u);
                              setResetErrorMessage(null);
                              resetForm.reset();
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-charcoal-600 hover:text-charcoal bg-canvas hover:bg-surface border border-border transition-colors"
                            title="Reset password and invalidate sessions"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Reset</span>
                          </button>

                          {/* Deactivate / Reactivate Toggle */}
                          {!isAdmin && !isSelf && (
                            <button
                              onClick={() => setToggleActiveUser(u)}
                              className={cn(
                                'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors',
                                u.is_active
                                  ? 'text-red-700 bg-red-50 hover:bg-red-100 border-red-200'
                                  : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200'
                              )}
                              title={u.is_active ? 'Deactivate user' : 'Reactivate user'}
                            >
                              {u.is_active ? (
                                <>
                                  <UserX className="w-3.5 h-3.5" />
                                  <span>Deactivate</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="w-3.5 h-3.5" />
                                  <span>Reactivate</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* =================================================================== */}
      {/* Create User Dialog                                                  */}
      {/* =================================================================== */}
      {createDialogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-md w-full p-6 space-y-6">
            <div className="flex items-start justify-between border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-canvas border border-border flex items-center justify-center text-charcoal">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-display font-semibold text-charcoal">
                    Provision New User
                  </h3>
                  <p className="text-xs text-text-secondary">
                    Create Auditor or Technician operational accounts.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreateDialogOpen(false)}
                className="p-1 rounded-md text-charcoal-400 hover:text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createErrorMessage && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{createErrorMessage}</span>
              </div>
            )}

            <form onSubmit={createForm.handleSubmit(handleCreateUser)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Username
                </label>
                <input
                  type="text"
                  {...createForm.register('username')}
                  placeholder="e.g. auditor_john or tech_maria"
                  className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-xs font-medium text-charcoal focus:outline-none focus:ring-1 focus:ring-navy focus:border-navy"
                />
                {createForm.formState.errors.username && (
                  <p className="text-[11px] text-red-600 mt-1">
                    {createForm.formState.errors.username.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Initial Password
                </label>
                <div className="relative">
                  <input
                    type={showCreatePassword ? 'text' : 'password'}
                    {...createForm.register('password')}
                    placeholder="Min 8 characters"
                    className="w-full pl-3 pr-10 py-2 bg-canvas border border-border rounded-lg text-xs font-medium text-charcoal focus:outline-none focus:ring-1 focus:ring-navy focus:border-navy"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword(!showCreatePassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal"
                  >
                    {showCreatePassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {createForm.formState.errors.password && (
                  <p className="text-[11px] text-red-600 mt-1">
                    {createForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Assign Operational Role
                </label>
                <select
                  {...createForm.register('role')}
                  className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-xs font-medium text-charcoal focus:outline-none focus:ring-1 focus:ring-navy focus:border-navy"
                >
                  <option value="Technician">Technician (Load/Unload Operations)</option>
                  <option value="Auditor">Auditor (Read-Only & Analytics)</option>
                </select>
                <p className="text-[11px] text-charcoal-400 mt-1">
                  Note: Administrator accounts cannot be created via standard provisioning.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setCreateDialogOpen(false)}
                  className="px-4 py-2 rounded-lg bg-canvas hover:bg-surface border border-border text-xs font-semibold text-charcoal transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createForm.formState.isSubmitting}
                  className="px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold transition-colors flex items-center gap-2"
                >
                  {createForm.formState.isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Provision Account</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* Edit Role Dialog                                                    */}
      {/* =================================================================== */}
      {editRoleUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-sm w-full p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-display font-semibold text-charcoal">
                  Change Operational Role
                </h3>
                <span className="text-xs font-mono text-text-secondary">
                  User: {editRoleUser.username}
                </span>
              </div>
              <button
                onClick={() => setEditRoleUser(null)}
                className="p-1 rounded-md text-charcoal-400 hover:text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-charcoal">
                Select New Role
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-3 p-3 rounded-lg border border-border bg-canvas cursor-pointer hover:bg-surface transition-colors">
                  <input
                    type="radio"
                    name="edit-role"
                    value="Technician"
                    checked={newSelectedRole === 'Technician'}
                    onChange={() => setNewSelectedRole('Technician')}
                    className="text-navy"
                  />
                  <div>
                    <span className="text-xs font-semibold text-charcoal block">Technician</span>
                    <span className="text-[11px] text-text-secondary">Warehouse load & unload execution</span>
                  </div>
                </label>

                <label className="flex items-center gap-3 p-3 rounded-lg border border-border bg-canvas cursor-pointer hover:bg-surface transition-colors">
                  <input
                    type="radio"
                    name="edit-role"
                    value="Auditor"
                    checked={newSelectedRole === 'Auditor'}
                    onChange={() => setNewSelectedRole('Auditor')}
                    className="text-navy"
                  />
                  <div>
                    <span className="text-xs font-semibold text-charcoal block">Auditor</span>
                    <span className="text-[11px] text-text-secondary">Read-only inventory & analytics access</span>
                  </div>
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                onClick={() => setEditRoleUser(null)}
                className="px-4 py-2 rounded-lg bg-canvas hover:bg-surface border border-border text-xs font-semibold text-charcoal transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveRole}
                disabled={isUpdatingRole}
                className="px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold transition-colors flex items-center gap-2"
              >
                {isUpdatingRole && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Save Role</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* Deactivate / Reactivate Confirmation Dialog                         */}
      {/* =================================================================== */}
      {toggleActiveUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-sm w-full p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <h3 className="text-base font-display font-semibold text-charcoal">
                Confirm {toggleActiveUser.is_active ? 'Deactivation' : 'Reactivation'}
              </h3>
              <button
                onClick={() => setToggleActiveUser(null)}
                className="p-1 rounded-md text-charcoal-400 hover:text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-xs text-text-secondary space-y-2">
              <p>
                Are you sure you want to{' '}
                <strong className="text-charcoal">
                  {toggleActiveUser.is_active ? 'deactivate' : 'reactivate'}
                </strong>{' '}
                account <strong className="text-charcoal font-mono">{toggleActiveUser.username}</strong>?
              </p>
              {toggleActiveUser.is_active ? (
                <p className="text-red-700 bg-red-50 p-2.5 rounded-lg border border-red-200">
                  Deactivated users immediately lose authentication and cannot obtain new tokens.
                </p>
              ) : (
                <p className="text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200">
                  Reactivating an account safely restores access while preserving previously set credentials.
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                onClick={() => setToggleActiveUser(null)}
                className="px-4 py-2 rounded-lg bg-canvas hover:bg-surface border border-border text-xs font-semibold text-charcoal transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmToggleActive}
                disabled={isTogglingActive}
                className={cn(
                  'px-4 py-2 rounded-lg text-xs font-semibold transition-colors flex items-center gap-2',
                  toggleActiveUser.is_active
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                )}
              >
                {isTogglingActive && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{toggleActiveUser.is_active ? 'Deactivate Account' : 'Reactivate Account'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* Reset Password Dialog                                               */}
      {/* =================================================================== */}
      {resetPasswordUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/60 backdrop-blur-sm animate-in fade-in duration-150"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-surface rounded-xl border border-border shadow-dropdown max-w-sm w-full p-6 space-y-5">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-md bg-canvas border border-border text-navy">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-display font-semibold text-charcoal">
                    Reset Password
                  </h3>
                  <span className="text-xs font-mono text-text-secondary">
                    {resetPasswordUser.username}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setResetPasswordUser(null)}
                className="p-1 rounded-md text-charcoal-400 hover:text-charcoal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resetErrorMessage && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{resetErrorMessage}</span>
              </div>
            )}

            <form onSubmit={resetForm.handleSubmit(handleResetPassword)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...resetForm.register('password')}
                    placeholder="Min 8 characters"
                    className="w-full pl-3 pr-10 py-2 bg-canvas border border-border rounded-lg text-xs font-medium text-charcoal focus:outline-none focus:ring-1 focus:ring-navy focus:border-navy"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal-400 hover:text-charcoal"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {resetForm.formState.errors.password && (
                  <p className="text-[11px] text-red-600 mt-1">
                    {resetForm.formState.errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-charcoal mb-1">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  {...resetForm.register('confirm_password')}
                  placeholder="Repeat new password"
                  className="w-full px-3 py-2 bg-canvas border border-border rounded-lg text-xs font-medium text-charcoal focus:outline-none focus:ring-1 focus:ring-navy focus:border-navy"
                />
                {resetForm.formState.errors.confirm_password && (
                  <p className="text-[11px] text-red-600 mt-1">
                    {resetForm.formState.errors.confirm_password.message}
                  </p>
                )}
              </div>

              <div className="p-2.5 rounded-lg bg-canvas border border-border text-[11px] text-text-secondary">
                Resetting password triggers backend token version bump and immediately invalidates all existing sessions.
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setResetPasswordUser(null)}
                  className="px-4 py-2 rounded-lg bg-canvas hover:bg-surface border border-border text-xs font-semibold text-charcoal transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetForm.formState.isSubmitting}
                  className="px-4 py-2 rounded-lg bg-charcoal hover:bg-charcoal-800 text-white text-xs font-semibold transition-colors flex items-center gap-2"
                >
                  {resetForm.formState.isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Reset & Invalidate Sessions</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
