import { getCredentials } from './auth';

const API_BASE_URL = (process.env.API_BASE_URL || process.env.RESOLVED_API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

export async function getAuthToken(role: 'Admin' | 'Auditor' | 'Technician'): Promise<string> {
  const creds = getCredentials(role);
  const resp = await fetch(`${API_BASE_URL}/api/v1/auth/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: creds.username, password: creds.password }),
  });

  if (!resp.ok) {
    throw new Error(`Failed to obtain auth token for ${role}: HTTP ${resp.status}`);
  }

  const data = await resp.json();
  return data.access;
}

export async function fetchLocations(token: string): Promise<any[]> {
  const resp = await fetch(`${API_BASE_URL}/api/v1/warehouse/locations/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error(`fetchLocations failed: HTTP ${resp.status}`);
  return resp.json();
}

export async function fetchAnalyticsSummary(token: string): Promise<any> {
  const resp = await fetch(`${API_BASE_URL}/api/v1/analytics/summary/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error(`fetchAnalyticsSummary failed: HTTP ${resp.status}`);
  return resp.json();
}

export async function fetchAnalyticsHistory(token: string): Promise<any> {
  const resp = await fetch(`${API_BASE_URL}/api/v1/analytics/history/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error(`fetchAnalyticsHistory failed: HTTP ${resp.status}`);
  return resp.json();
}

export async function fetchShuttle(token: string): Promise<any> {
  const resp = await fetch(`${API_BASE_URL}/api/v1/shuttle/`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!resp.ok) throw new Error(`fetchShuttle failed: HTTP ${resp.status}`);
  return resp.json();
}
