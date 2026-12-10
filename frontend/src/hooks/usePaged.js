import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Paged list loader ("Load more" pattern, ideal for mobile).
 * fetchPage(page) must resolve to { items, pagination }.
 */
export default function usePaged(fetchPage, deps = []) {
  const [s, setS] = useState({ items: [], page: 1, pages: 1, total: 0, loading: true, loadingMore: false, error: '', moreError: '' });
  const fnRef = useRef(fetchPage);
  fnRef.current = fetchPage;
  const stateRef = useRef(s);
  stateRef.current = s;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let alive = true;
    setS((x) => ({ ...x, items: [], loading: true, error: '', moreError: '' }));
    fnRef.current(1)
      .then(({ items, pagination }) => {
        if (!alive) return;
        setS({
          items, page: 1, pages: pagination?.pages || 1, total: pagination?.total ?? items.length,
          loading: false, loadingMore: false, error: '', moreError: '',
        });
      })
      .catch((e) => alive && setS((x) => ({ ...x, items: [], loading: false, error: e?.userMessage || e?.message || 'Something went wrong.' })));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, ...deps]);

  const loadMore = useCallback(async () => {
    const cur = stateRef.current;
    if (cur.loadingMore || cur.loading || cur.page >= cur.pages) return;
    setS((x) => ({ ...x, loadingMore: true, moreError: '' }));
    try {
      const { items, pagination } = await fnRef.current(cur.page + 1);
      setS((x) => ({ ...x, items: [...x.items, ...items], page: cur.page + 1, pages: pagination?.pages || x.pages, loadingMore: false }));
    } catch (e) {
      setS((x) => ({ ...x, loadingMore: false, moreError: e?.userMessage || 'Could not load more.' }));
    }
  }, []);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  return { ...s, hasMore: s.page < s.pages, loadMore, reload };
}
