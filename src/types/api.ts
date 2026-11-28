/**
 * TypeScript API contracts strictly aligned with Django REST Framework serializers in VECTRA.
 */

export type ApplicationRole = 'Admin' | 'Auditor' | 'Technician';

export interface AuthUser {
  id: number;
  username: string;
  role: ApplicationRole;
  is_active: boolean;
  date_joined?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  access: string;
  refresh: string;
  user: {
    id: number;
    username: string;
    role: ApplicationRole;
    is_active: boolean;
  };
}

export interface RefreshRequest {
  refresh: string;
}

export interface RefreshResponse {
  access: string;
  refresh?: string;
}

export interface LogoutRequest {
  refresh: string;
}

export type LocationStatus = 'FREE' | 'OCCUPIED' | 'TRANSFER';

export interface NestedPallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  loaded_at: string;
}

export interface StorageLocation {
  code: string;
  row: number;
  column: string;
  is_transfer_point: boolean;
  is_occupied: boolean;
  status: LocationStatus;
  pallet: NestedPallet | null;
}

export interface Pallet {
  id: number;
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  location: string | null;
  loaded_at: string;
  unloaded_at: string | null;
  is_active: boolean;
}

export interface LoadPalletRequest {
  pallet_number: string;
  barcode: string;
  product_name: string;
  quantity: number;
  destination: string;
}

export interface UnloadPalletRequest {
  location: string;
  pallet_id: number;
}

export interface WarehouseMutationResponse {
  pallet: Pallet;
  location: StorageLocation;
}

export interface AnalyticsSummary {
  total_capacity: number;
  occupied_count: number;
  free_count: number;
  occupancy_percentage: number;
}

export interface DailyOccupancy {
  date: string;
  occupied_count: number;
  free_count: number;
  occupancy_percentage: number;
}

export interface AnalyticsHistory {
  days: number;
  timezone: string;
  history: DailyOccupancy[];
}

export type ShuttleStatus = 'IDLE' | 'BUSY' | 'OFFLINE' | 'ERROR';

export interface Shuttle {
  identifier: string;
  status: ShuttleStatus;
  battery_level: number;
}

export interface ManagedUser {
  id: number;
  username: string;
  role: ApplicationRole;
  is_active: boolean;
  date_joined: string;
}

export interface APIErrorDetail {
  message: string;
  code?: string;
  fieldErrors?: Record<string, string[]>;
  status?: number;
}
