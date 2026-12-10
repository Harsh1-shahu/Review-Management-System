import { useCallback, useEffect, useRef, useState } from 'react';
import { listReviews } from '../api/reviewApi';
import { getMyActivity } from '../api/employeeApi';

/**
 * Notification feed for the top-bar bell.
 *
 * The backend has no dedicated notifications endpoint, so the feed is built from
 * endpoints that already exist:
 *   company  -> GET /company/reviews          (recently received reviews)
 *   employee -> GET /employee/activity        (reviews that came through their QR)
 *   admin    -> nothing available yet (bell shows an empty state)
 *
 * "Unread" = newer than the last time the person opened the bell (kept per role
 * in localStorage). On the very first load the baseline is "now", so existing
 * history does not show up as a pile of unread items.
 *
 * If a real notifications endpoint is added later, only `FEEDS` below changes.
 */
const FEEDS = {
  company: async () => {
    const d = await listReviews({ page: 1, limit: 10 });
    return (d?.history || []).map((h) => ({
      id: h._id,
      rating: h.rating,
      title: `New ${h.rating}★ review`,
      text: h.suggestionText || h.suggestionId?.text || 'A customer continued to Google.',
      meta: h.employeeId?.name ? `via ${h.employeeId.name}` : '',
      at: h.createdAt,
    }));
  },
  employee: async () => {
    const d = await getMyActivity({ page: 1, limit: 10 });
    return (d?.history || []).map((h) => ({
      id: h._id,
      rating: h.rating,
      title: `New ${h.rating}★ review from your QR`,
      text: h.suggestionText || h.suggestionId?.text || 'A customer continued to Google.',
      meta: '',
      at: h.createdAt,
    }));
  },
};

const POLL_MS = 60000;
const seenKey = (role) => `rm.notif.seen.${role}`;
const readSeen = (role) => {
  try { return localStorage.getItem(seenKey(role)); } catch { return null; }
};
const writeSeen = (role, iso) => {
  try { localStorage.setItem(seenKey(role), iso); } catch { /* ignore */ }
};

export default function useNotifications(role) {
  const feed = FEEDS[role];
  const supported = !!feed;
  const [items, setItems] = useState([]);
  const [seen, setSeen] = useState(() => readSeen(role));
  const [loading, setLoading] = useState(supported);
  const seenRef = useRef(seen);
  seenRef.current = seen;

  const refresh = useCallback(async () => {
    if (!feed) return;
    try {
      const next = await feed();
      setItems(next);
      if (!seenRef.current) {
        const now = new Date().toISOString();
        writeSeen(role, now);
        setSeen(now);
      }
    } catch {
      /* notifications are optional – never surface an error or break the app */
    } finally {
      setLoading(false);
    }
  }, [feed, role]);

  useEffect(() => {
    if (!supported) return undefined;
    refresh();
    const t = setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
    return () => clearInterval(t);
  }, [supported, refresh]);

  const unreadIds = new Set(
    items.filter((n) => seen && new Date(n.at).getTime() > new Date(seen).getTime()).map((n) => n.id)
  );

  const markSeen = useCallback(() => {
    const now = new Date().toISOString();
    writeSeen(role, now);
    setSeen(now);
  }, [role]);

  return { supported, items, loading, unread: unreadIds.size, unreadIds, markSeen, refresh };
}
