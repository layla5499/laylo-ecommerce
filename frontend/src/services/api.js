import axios from 'axios';

// In development Vite proxies /api to the backend. In production the frontend host proxies
// /api too (see vercel.json), so cookies stay first-party. VITE_API_URL is only for setups
// where the API lives on a different origin.
const baseURL = `${(import.meta.env.VITE_API_URL || '').replace(/\/$/, '')}/api`;
export const ASSET_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const api = axios.create({ baseURL, withCredentials: true, timeout: 30000 });

let csrfToken = null;
let csrfPromise = null;

export async function ensureCsrf(force = false) {
  if (csrfToken && !force) return csrfToken;
  if (!csrfPromise || force) {
    csrfPromise = axios
      .get(`${baseURL}/csrf-token`, { withCredentials: true })
      .then((r) => (csrfToken = r.data.csrfToken))
      .finally(() => (csrfPromise = null));
  }
  return csrfPromise;
}

api.interceptors.request.use(async (config) => {
  if (!['get', 'head', 'options'].includes((config.method || 'get').toLowerCase())) {
    config.headers['X-CSRF-Token'] = await ensureCsrf();
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const { config, response } = error;
    // Token can go stale (e.g. cookie cleared); refresh once and retry
    if (response?.status === 403 && /CSRF/i.test(response.data?.message || '') && !config._csrfRetried) {
      config._csrfRetried = true;
      config.headers['X-CSRF-Token'] = await ensureCsrf(true);
      return api(config);
    }
    return Promise.reject(error);
  },
);

export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ERR_NETWORK') return 'Cannot reach the server. Please check your connection.';
  if (err?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  return fallback;
};

/** Resolves image URLs: absolute URLs as-is, /uploads paths via the API origin. */
export const imageUrl = (url) => {
  if (!url) return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="#f1f1f4"/></svg>');
  return url.startsWith('/uploads') ? `${ASSET_BASE}${url}` : url;
};
