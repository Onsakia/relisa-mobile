/**
 * API Service - Backend communication layer.
 * All CRUD operations for the Django REST API.
 * Uses token authentication with automatic offline fallback.
 */
import { config } from './env';
import type { Plot, StatsSummary } from '@/types';

// ═══════════════════════════════════════════════════════════════
//  AUTH HELPERS
// ═══════════════════════════════════════════════════════════════

function getToken(): string | null {
  return localStorage.getItem('ec_survey_token');
}

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Token ${token}`;
  }
  return headers;
}

// ═══════════════════════════════════════════════════════════════
//  CORE FETCH
// ═══════════════════════════════════════════════════════════════

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const resp = await fetch(url, {
    ...options,
    headers: { ...getHeaders(), ...(options?.headers || {}) },
  });
  if (!resp.ok) {
    if (resp.status === 401) {
      localStorage.removeItem('ec_survey_token');
      throw new Error('Authentication required. Please log in.');
    }
    const err = await resp.json().catch(() => ({ detail: `HTTP ${resp.status}` }));
    throw new Error(err.detail || err.error || `HTTP ${resp.status}`);
  }
  if (resp.status === 204) return undefined as T;
  return await resp.json() as T;
}

// ═══════════════════════════════════════════════════════════════
//  AUTH
// ═══════════════════════════════════════════════════════════════

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  is_staff?: boolean;
}

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export async function loginUser(username: string, password: string): Promise<LoginResponse> {
  const resp = await fetch(`${config.authEndpoint}/login/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: 'Login failed' }));
    throw new Error(err.error || 'Login failed');
  }
  const data = await resp.json() as LoginResponse;
  localStorage.setItem('ec_survey_token', data.token);
  localStorage.setItem('ec_survey_user', JSON.stringify(data.user));
  return data;
}

export async function registerUser(username: string, password: string, email?: string): Promise<LoginResponse> {
  const resp = await fetch(`${config.authEndpoint}/register/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, email }),
  });
  if (!resp.ok) {
    const err = await resp.json().catch(() => ({ error: 'Registration failed' }));
    throw new Error(err.error || 'Registration failed');
  }
  const data = await resp.json() as LoginResponse;
  localStorage.setItem('ec_survey_token', data.token);
  localStorage.setItem('ec_survey_user', JSON.stringify(data.user));
  return data;
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = getToken();
  if (!token) return null;
  try {
    const user = await apiFetch<AuthUser>(`${config.authEndpoint}/me/`);
    localStorage.setItem('ec_survey_user', JSON.stringify(user));
    return user;
  } catch {
    return null;
  }
}

export function logoutUser(): void {
  localStorage.removeItem('ec_survey_token');
  localStorage.removeItem('ec_survey_user');
}

export function getStoredUser(): AuthUser | null {
  const raw = localStorage.getItem('ec_survey_user');
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

export function isAuthenticated(): boolean {
  return !!getToken();
}

// ═══════════════════════════════════════════════════════════════
//  PLOTS
// ═══════════════════════════════════════════════════════════════

export interface PlotListParams {
  province?: string;
  forest_type?: string;
  ordering?: string;
  page?: number;
  search?: string;
  lat?: number;
  lon?: number;
  radius?: number;
}

export async function fetchPlots(params?: PlotListParams): Promise<{ results: Plot[]; count: number }> {
  const query = new URLSearchParams();
  if (params?.province) query.set('province', params.province);
  if (params?.forest_type) query.set('forest_type', params.forest_type);
  if (params?.ordering) query.set('ordering', params.ordering);
  if (params?.page) query.set('page', String(params.page));
  if (params?.lat) query.set('lat', String(params.lat));
  if (params?.lon) query.set('lon', String(params.lon));
  if (params?.radius) query.set('radius', String(params.radius));
  const url = `${config.plotsEndpoint}/?${query.toString()}`;
  return await apiFetch(url);
}

export async function fetchPlot(id: string | number): Promise<Plot> {
  return await apiFetch(`${config.plotsEndpoint}/${id}/`);
}

export async function createPlot(plotData: Record<string, unknown>): Promise<Plot> {
  return await apiFetch(config.plotsEndpoint, {
    method: 'POST',
    body: JSON.stringify(plotData),
  });
}

export async function updatePlot(id: string | number, plotData: Record<string, unknown>): Promise<Plot> {
  return await apiFetch(`${config.plotsEndpoint}/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(plotData),
  });
}

export async function deletePlot(id: string | number): Promise<void> {
  await apiFetch(`${config.plotsEndpoint}/${id}/`, { method: 'DELETE' });
}

// ═══════════════════════════════════════════════════════════════
//  TREES
// ═══════════════════════════════════════════════════════════════

export async function fetchTrees(plotId?: string | number): Promise<Array<Record<string, unknown>>> {
  const query = plotId ? `?plot=${plotId}` : '';
  return await apiFetch(`${config.treesEndpoint}/${query}`);
}

// ═══════════════════════════════════════════════════════════════
//  SOIL
// ═══════════════════════════════════════════════════════════════

export async function fetchSoilSamples(plotId?: string | number): Promise<Array<Record<string, unknown>>> {
  const query = plotId ? `?plot=${plotId}` : '';
  return await apiFetch(`${config.soilEndpoint}/${query}`);
}

// ═══════════════════════════════════════════════════════════════
//  WATER
// ═══════════════════════════════════════════════════════════════

export async function fetchWaterAssessments(plotId?: string | number): Promise<Array<Record<string, unknown>>> {
  const query = plotId ? `?plot=${plotId}` : '';
  return await apiFetch(`${config.waterEndpoint}/${query}`);
}

// ═══════════════════════════════════════════════════════════════
//  SOCIO-ECONOMIC
// ═══════════════════════════════════════════════════════════════

export async function fetchSocioeconomic(plotId?: string | number): Promise<Array<Record<string, unknown>>> {
  const query = plotId ? `?plot=${plotId}` : '';
  return await apiFetch(`${config.socioEndpoint}/${query}`);
}

// ═══════════════════════════════════════════════════════════════
//  STATS
// ═══════════════════════════════════════════════════════════════

export async function fetchStats(): Promise<StatsSummary> {
  return await apiFetch(`${config.statsEndpoint}/summary/`);
}

// ═══════════════════════════════════════════════════════════════
//  SURVEY SUBMISSION
// ═══════════════════════════════════════════════════════════════

export interface SurveySubmission {
  instance_id: string;
  form_id: string;
  status: string;
  data: Record<string, unknown>;
  device_id: string;
  enumerator: string;
  created_at: number;
  submitted_at?: number | null;
}

export interface SurveyResponse {
  instance_id: string;
  status: string;
  message: string;
  plot_id?: string;
}

export async function submitSurvey(record: SurveySubmission): Promise<SurveyResponse> {
  return await apiFetch(`${config.plotsEndpoint}/submit_survey/`, {
    method: 'POST',
    body: JSON.stringify(record),
  });
}

// ═══════════════════════════════════════════════════════════════
//  UPLOADED LAYERS (Spatial Data)
// ═══════════════════════════════════════════════════════════════

export interface ApiLayer {
  id: number;
  name: string;
  layer_type: string;
  geojson: GeoJSON.FeatureCollection;
  geojson_data: GeoJSON.FeatureCollection;
  color: string;
  visible: boolean;
  feature_count: number;
  uploaded_by_username: string;
  uploaded_by_id: number;
  uploaded_at: string;
  updated_at: string;
}

export interface LayerUploadPayload {
  name: string;
  geojson: GeoJSON.FeatureCollection;
  color: string;
  layer_type: string;
}

/**
 * Fetch all uploaded layers for current user.
 */
export async function fetchLayers(): Promise<{ results: ApiLayer[]; count: number }> {
  return await apiFetch(`${config.layersEndpoint}/`);
}

/**
 * Upload a new spatial layer (GeoJSON, Shapefile, etc.).
 * Uses the dedicated upload endpoint that handles GeometryCollection conversion.
 */
export async function uploadLayer(payload: LayerUploadPayload): Promise<ApiLayer> {
  return await apiFetch(`${config.layersEndpoint}/upload/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Update layer visibility or other properties.
 */
export async function updateLayer(id: number, updates: Partial<ApiLayer>): Promise<ApiLayer> {
  return await apiFetch(`${config.layersEndpoint}/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
}

/**
 * Delete a layer (and its PostGIS geometry).
 */
export async function deleteLayer(id: number): Promise<void> {
  await apiFetch(`${config.layersEndpoint}/${id}/`, { method: 'DELETE' });
}

// ═══════════════════════════════════════════════════════════════
//  HEALTH CHECK
// ═══════════════════════════════════════════════════════════════

export async function checkApiHealth(): Promise<boolean> {
  try {
    const resp = await fetch(`${config.apiBase}/api/stats/summary/`, {
      method: 'HEAD',
      headers: getHeaders(),
    });
    return resp.ok;
  } catch {
    return false;
  }
}