import axios, { AxiosError } from 'axios';
import { APIErrorDetail } from '@/types/api';

/**
 * Parses diverse DRF error formats, field validation dicts, and network errors
 * into a structured, user-friendly APIErrorDetail.
 */
export function parseAPIError(error: unknown): APIErrorDetail {
  if (!axios.isAxiosError(error)) {
    if (error instanceof Error) {
      return { message: error.message };
    }
    return { message: 'An unexpected application error occurred.' };
  }

  const axiosError = error as AxiosError<any>;
  const status = axiosError.response?.status;
  const data = axiosError.response?.data;

  // Handle specific HTTP Status Codes
  if (status === 503) {
    return {
      status,
      message: data?.detail || 'Warehouse service is temporarily busy or waking up. Please retry in a moment.',
      code: 'SERVICE_UNAVAILABLE',
    };
  }

  if (status === 502 || status === 504) {
    return {
      status,
      message: 'VECTRA backend is initializing or waking up from idle mode (cold start). Please allow 30-60 seconds and retry.',
      code: 'GATEWAY_TIMEOUT',
    };
  }

  if (status === 409) {
    return {
      status,
      message: data?.detail || 'Inventory conflict: The location or pallet state has changed.',
      code: 'CONFLICT',
    };
  }

  if (status === 403) {
    return {
      status,
      message: data?.detail || 'Access denied: Your account role does not have permission for this action.',
      code: 'FORBIDDEN',
    };
  }

  if (status === 401) {
    return {
      status,
      message: data?.detail || 'Session expired or invalid. Please sign in again.',
      code: 'UNAUTHORIZED',
    };
  }

  if (status === 404) {
    return {
      status,
      message: data?.detail || 'The requested warehouse resource was not found.',
      code: 'NOT_FOUND',
    };
  }

  // Handle field-level validation errors (HTTP 400)
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') {
      return { status, message: data.detail };
    }

    const fieldErrors: Record<string, string[]> = {};
    const messages: string[] = [];

    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value)) {
        const strValues = value.map((v) => (typeof v === 'string' ? v : JSON.stringify(v)));
        fieldErrors[key] = strValues;
        messages.push(`${key}: ${strValues.join(', ')}`);
      } else if (typeof value === 'string') {
        fieldErrors[key] = [value];
        messages.push(`${key}: ${value}`);
      }
    }

    if (messages.length > 0) {
      return {
        status,
        message: messages.join(' | '),
        fieldErrors,
        code: 'VALIDATION_ERROR',
      };
    }
  }

  if (axiosError.code === 'ECONNABORTED' || axiosError.message?.toLowerCase().includes('timeout')) {
    return {
      status: 0,
      message: 'Connection timed out. The backend service may be waking up from cold sleep (Render / Neon free tier). Please retry in a few moments.',
      code: 'TIMEOUT',
    };
  }

  if (axiosError.message === 'Network Error') {
    return {
      status: 0,
      message: 'Unable to connect to VECTRA backend server. If the service was idle, it may be completing a cold start. Please retry in a few moments.',
      code: 'NETWORK_ERROR',
    };
  }

  return {
    status,
    message: axiosError.message || 'An error occurred during request processing.',
  };
}
