/**
 * Environment configuration.
 * Uses relative URLs for Vite proxy (routes /api/* to Django backend).
 * This eliminates CORS issues during development.
 */

// For production builds, set VITE_API_URL env variable
// For development, Vite proxy handles routing to localhost:8000
const PROD_API = import.meta.env.VITE_API_URL || '';

// Use empty string for same-origin (Vite proxy forwards to Django)
const API_BASE = PROD_API || '';

export const API_BASE_URL = API_BASE;

export const config = {
  apiBase: API_BASE,
  apiVersion: 'api',
  authEndpoint: `${API_BASE}/api/auth`,
  plotsEndpoint: `${API_BASE}/api/plots`,
  treesEndpoint: `${API_BASE}/api/trees`,
  soilEndpoint: `${API_BASE}/api/soil`,
  waterEndpoint: `${API_BASE}/api/water`,
  socioEndpoint: `${API_BASE}/api/socioeconomic`,
  statsEndpoint: `${API_BASE}/api/stats`,

  // Layer endpoints for uploaded spatial data
  layersEndpoint: `${API_BASE}/api/layers`,
  layerUploadEndpoint: `${API_BASE}/api/layers/upload`,
  layerUpdateEndpoint: `${API_BASE}/api/layers/{id}/`,
  layerDeleteEndpoint: `${API_BASE}/api/layers/{id}/`,
};