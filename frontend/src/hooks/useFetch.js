import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * Tiny data-loading hook.
 *   const { data, loading, error, reload } = useFetch(() => api(), [deps]);
 * `loading` is true on first load AND on reload; check `!data` to decide
 * whether to show a full skeleton or just keep showing the stale data.
 */
export default function useFetch(fn, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null });
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  fnRef.current = fn;

  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fnRef.current()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((e) =>
        alive &&
        setState((s) => ({ data: s.data, loading: false, error: e?.userMessage || e?.message || 'Something went wrong.' }))
      );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...state, reload };
}
