/**
 * Environment configuration.
 * Uses relative URLs for Vite proxy (routes /api/* to Django backend).
 * For mobile builds, connects directly to Django backend.
 */

import { Capacitor } from '@capacitor/core';

// For production builds, set VITE_API_URL env variable
const PROD_API = import.meta.env.VITE_API_URL || '';

// Mobile: connect directly to Django backend on your PC's IP
// Desktop: use Vite proxy (empty string = same-origin)
// const MOBILE_API = 'http://192.168.1.65:8000';
const MOBILE_API = 'https://kim-evaluating-estimates-marco.trycloudflare.com';


const API_BASE = Capacitor.isNativePlatform() 
  ? MOBILE_API 
  : (PROD_API || '');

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