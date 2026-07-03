/**
 * Environment configuration.
 * Change API_BASE_URL to point to your Django backend.
 */
const DEV_API = 'http://localhost:8000';

export const API_BASE_URL = import.meta.env.VITE_API_URL || DEV_API;

export const config = {
  apiBase: API_BASE_URL,
  apiVersion: 'api',
  authEndpoint: `${API_BASE_URL}/api/auth`,
  plotsEndpoint: `${API_BASE_URL}/api/plots`,
  treesEndpoint: `${API_BASE_URL}/api/trees`,
  soilEndpoint: `${API_BASE_URL}/api/soil`,
  waterEndpoint: `${API_BASE_URL}/api/water`,
  socioEndpoint: `${API_BASE_URL}/api/socioeconomic`,
  statsEndpoint: `${API_BASE_URL}/api/stats`,

  // NEW: Layer endpoints for uploaded spatial data
  layersEndpoint: `${API_BASE_URL}/api/layers`,
  layerUploadEndpoint: `${API_BASE_URL}/api/layers/upload`,
  layerUpdateEndpoint: `${API_BASE_URL}/api/layers/{id}/`,
  layerDeleteEndpoint: `${API_BASE_URL}/api/layers/{id}/`,
};
