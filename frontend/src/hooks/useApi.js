import { useCallback, useEffect, useRef, useState } from 'react';
import { api, getErrorMessage } from '../services/api';

/** GET a resource; re-fetches when url/params change. Returns { data, loading, error, reload, setData }. */
export function useApi(url, params, { enabled = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(url) && enabled);
  const [error, setError] = useState(null);
  const key = JSON.stringify(params ?? {});
  const reqId = useRef(0);

  const load = useCallback(async () => {
    if (!url || !enabled) return;
    const id = ++reqId.current;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(url, { params: JSON.parse(key) });
      if (id === reqId.current) setData(res.data);
    } catch (err) {
      if (id === reqId.current) setError(getErrorMessage(err));
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [url, key, enabled]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load, setData };
}

export function useDebounce(value, delay = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | LAYLA` : 'LAYLA | Curated essentials for modern living';
  }, [title]);
}
