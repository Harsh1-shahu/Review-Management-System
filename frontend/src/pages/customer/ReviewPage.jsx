import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useParams } from 'react-router-dom';

import {
  Star,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  ExternalLink,
  Copy,
  QrCode,
  WifiOff,
  Loader2,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

import { Frame } from '../../components/AppShell';

import { Avatar, Button, Banner } from '../../components/ui';

import * as publicApi from '../../api/publicApi';

import { errMsg } from '../../api/axios';

import { copyText } from '../../utils/clipboard';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'];

const GAP = 10; // keep in sync with .carousel gap in CSS

const MAX_REVIEW_CHARS = 1000;

/**
 * Horizontal, swipeable suggestion strip.
 * Whichever card is currently centered (by swipe, arrow tap, or tapping
 * a card to bring it to center) is reported up via onIndexChange.
 * There is no separate "use this" action.
 * The centered card IS the active suggestion.
 */
function SuggestionCarousel({ items, rating, onIndexChange, label }) {
  const trackRef = useRef(null);
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);

    if (trackRef.current) {
      trackRef.current.scrollLeft = 0;
    }
  }, [items]);

  useEffect(() => {
    if (items[idx]) {
      onIndexChange(items[idx]);
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, items]);

  const step = () => {
    const card = trackRef.current?.firstElementChild;
    return card ? card.offsetWidth + GAP : 0;
  };

  const onScroll = () => {
    const s = step();

    if (s) {
      setIdx(
        Math.max(
          0,
          Math.min(
            items.length - 1,
            Math.round(trackRef.current.scrollLeft / s)
          )
        )
      );
    }
  };

  const goTo = (i) => {
    const clamped = Math.max(0, Math.min(items.length - 1, i));

    trackRef.current?.scrollTo({
      left: clamped * step(),
      behavior: 'smooth',
    });

    setIdx(clamped);
  };

  return (
    <>
      <div className="carousel-wrap">
        <button
          type="button"
          className="car-arrow left"
          aria-label="Previous"
          disabled={idx === 0}
          onClick={() => goTo(idx - 1)}
        >
          <ChevronLeft size={16} />
        </button>

        <div
          className="carousel"
          ref={trackRef}
          onScroll={onScroll}
          aria-label={label}
        >
          {items.map((s, i) => (
            <button
              key={s.key}
              type="button"
              className={`s-card ${i === idx ? 'current' : ''}`}
              aria-pressed={i === idx}
              aria-label={`${label} ${i + 1} of ${items.length}`}
              onClick={() => goTo(i)}
            >
              <span className="s-stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    size={11}
                    fill={n <= rating ? 'currentColor' : 'none'}
                  />
                ))}
              </span>

              <span className="s-text">{s.text}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="car-arrow right"
          aria-label="Next"
          disabled={idx >= items.length - 1}
          onClick={() => goTo(idx + 1)}
        >
          <ChevronRight size={16} />
        </button>
      </div>

      <div className="dots" aria-hidden="true">
        {items.slice(0, 9).map((s, i) => (
          <span
            key={s.key}
            className={i === Math.min(idx, 8) ? 'on' : ''}
          />
        ))}
      </div>
    </>
  );
}

// Accepts ["text", ...] or [{ text }, ...]; returns 3-5 clean items.
const normalizeAi = (raw) =>
  (Array.isArray(raw) ? raw : [])
    .map((x) => (typeof x === 'string' ? x : x?.text))
    .map((t) => (typeof t === 'string' ? t.trim() : ''))
    .filter(Boolean)
    .slice(0, 5)
    .map((text, i) => ({
      key: `ai-${i}`,
      text: text.slice(0, MAX_REVIEW_CHARS),
    }));

/**
 * Public customer flow (no login).
 *
 * Backend sequence:
 * GET scan
 * -> POST session
 * -> POST rating
 * -> POST suggestion (manual only)
 * -> POST copied
 * -> POST google-redirect
 * -> POST complete
 *
 * AI:
 * POST /public/review/:qrToken/ai-suggestions
 */
export default function ReviewPage() {
  const { qrToken } = useParams();

  const [page, setPage] = useState({ status: 'loading' });
  const [rating, setRating] = useState(0);

  const [sugs, setSugs] = useState(null);
  const [sugLoading, setSugLoading] = useState(false);
  const [sugError, setSugError] = useState('');

  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const [phase, setPhase] = useState('pick'); // pick | copied

  const [chosenText, setChosenText] = useState('');
  const [copyOk, setCopyOk] = useState(true);

  const [redirectUrl, setRedirectUrl] = useState('');

  // Textarea is the single source of truth.
  const [reviewText, setReviewText] = useState('');

  // { key, source: 'manual' | 'ai', id?, text }
  const [active, setActive] = useState(null);

  const editedRef = useRef(false);

  // AI suggestions
  const [aiMode, setAiMode] = useState(false);
  const [aiSugs, setAiSugs] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const sessionP = useRef(null);

  const ratingRef = useRef(0);
  const timerRef = useRef(null);
  const leavingRef = useRef(false);

  const aiReqRef = useRef(0);
  const aiLoadingRef = useRef(false);

  // rating -> suggestions
  const aiCache = useRef({});

  const aiModeRef = useRef(false);
  aiModeRef.current = aiMode;

  const load = useCallback(() => {
    let alive = true;

    setPage({ status: 'loading' });

    publicApi
      .getReviewPage(qrToken)
      .then((data) => {
        if (alive) {
          setPage({
            status: 'ready',
            data,
          });
        }
      })
      .catch((e) => {
        if (alive) {
          setPage({
            status: e.response?.status === 404 ? 'invalid' : 'error',
            message: errMsg(e),
          });
        }
      });

    return () => {
      alive = false;
    };
  }, [qrToken]);

  useEffect(() => load(), [load]);

  useEffect(
    () => () => clearTimeout(timerRef.current),
    []
  );

  const company = page.data?.company;

  const ensureSession = () => {
    if (!sessionP.current) {
      sessionP.current = publicApi
        .startSession(qrToken)
        .then((s) => s.sessionToken)
        .catch((e) => {
          sessionP.current = null;
          throw e;
        });
    }

    return sessionP.current;
  };

  /**
   * Generate AI suggestions.
   *
   * IMPORTANT:
   * AI endpoint expects qrToken, NOT sessionToken.
   *
   * Backend response after unwrap:
   * {
   *   rating,
   *   reviews: [...]
   * }
   */
  const loadAi = async (n, { force = false } = {}) => {
    if (aiLoadingRef.current) return;

    if (!force && aiCache.current[n]) {
      setAiSugs(aiCache.current[n]);
      setAiError('');
      return;
    }

    const req = ++aiReqRef.current;

    aiLoadingRef.current = true;
    setAiLoading(true);
    setAiError('');

    try {
      // Keep session creation because the normal customer flow
      // still needs the session for tracking.
      const token = await ensureSession();

      // IMPORTANT:
      // AI API needs qrToken, not session token.
      const res = await publicApi.generateAiReviews(qrToken, n);

      // Backend returns "reviews", not "suggestions".
      const items = normalizeAi(res?.reviews);

      if (!items.length) {
        throw new Error('empty');
      }

      aiCache.current[n] = items;

      if (
        aiReqRef.current === req &&
        ratingRef.current === n
      ) {
        setAiSugs(items);
      }
    } catch {
      if (
        aiReqRef.current === req &&
        ratingRef.current === n
      ) {
        setAiSugs(null);

        setAiError(
          'Couldn’t generate AI reviews right now. You can still use the suggestions or write your own.'
        );
      }
    } finally {
      aiLoadingRef.current = false;
      setAiLoading(false);

      if (
        ratingRef.current !== n &&
        aiModeRef.current
      ) {
        loadAi(ratingRef.current);
      }
    }
  };

  const toggleAi = () => {
    if (aiMode) {
      setAiMode(false);
      return;
    }

    setAiMode(true);

    if (rating) {
      loadAi(rating);
    }
  };

  const pickRating = async (n) => {
    if (busy) return;

    editedRef.current = false;

    setActive(null);

    ratingRef.current = n;
    setRating(n);

    setSugs(null);
    setSugError('');
    setActionError('');

    setSugLoading(true);

    setAiSugs(null);
    setAiError('');

    if (aiMode) {
      loadAi(n);
    }

    try {
      const token = await ensureSession();

      const res = await publicApi.selectRating(token, n);

      if (ratingRef.current !== n) return;

      setSugs(res.suggestions || []);
    } catch (e) {
      if (ratingRef.current === n) {
        setSugError(errMsg(e));
      }
    } finally {
      if (ratingRef.current === n) {
        setSugLoading(false);
      }
    }
  };

  // Centered manual suggestion becomes active.
  const onManualIndex = (s) => {
    setActive({
      key: s.key,
      source: 'manual',
      id: s.id,
      text: s.text,
    });

    if (!editedRef.current) {
      setReviewText(s.text);
    }
  };

  // Centered AI suggestion becomes active.
  const onAiIndex = (s) => {
    setActive({
      key: s.key,
      source: 'ai',
      text: s.text,
    });

    if (!editedRef.current) {
      setReviewText(s.text);
    }
  };

  const onTextChange = (e) => {
    editedRef.current = true;

    setReviewText(
      e.target.value.slice(0, MAX_REVIEW_CHARS)
    );

    setActionError('');
  };

  const goToGoogle = async (url, token) => {
    if (leavingRef.current) return;

    leavingRef.current = true;

    let target = url;

    try {
      const g = await publicApi.markGoogleRedirect(token);

      target = g?.redirectUrl || url;

      await publicApi
        .completeSession(token)
        .catch(() => {});
    } catch {
      // Tracking failure must never block the customer.
    }

    window.location.assign(target);
  };

  const sendReview = async () => {
    const text = reviewText.trim();

    if (!text || busy) return;

    setBusy(true);
    setActionError('');

    const copying = copyText(text);

    try {
      const token = await ensureSession();

      // Only manual suggestions have backend suggestion IDs.
      // AI suggestions are generated text and do not use selectSuggestion.
      if (
        active?.source === 'manual' &&
        active.id
      ) {
        await publicApi.selectSuggestion(
          token,
          active.id
        );
      }

      const ok = await copying;

      setChosenText(text);
      setCopyOk(ok);

      setRedirectUrl(company.googleReviewUrl);

      setPhase('copied');

      publicApi
        .markCopied(token)
        .catch(() => {});

      if (ok) {
        timerRef.current = setTimeout(
          () =>
            goToGoogle(
              company.googleReviewUrl,
              token
            ),
          1600
        );
      }
    } catch (e) {
      setActionError(errMsg(e));
      setBusy(false);
    }
  };

  const copyAgain = async () => {
    const ok = await copyText(chosenText);

    setCopyOk(ok);
  };

  const manualItems = useMemo(
    () =>
      Array.isArray(sugs)
        ? sugs.map((s) => ({
            ...s,
            key: s.id,
          }))
        : [],
    [sugs]
  );

  const aiItems = useMemo(
    () => aiSugs || [],
    [aiSugs]
  );

  // ---------------- render ----------------

  if (page.status === 'loading') {
    return (
      <Frame className="customer">
        <div className="center-fill">
          <Loader2
            className="spin"
            size={28}
          />
        </div>
      </Frame>
    );
  }

  if (
    page.status === 'invalid' ||
    page.status === 'error'
  ) {
    const invalid = page.status === 'invalid';

    return (
      <Frame className="customer">
        <div className="center-fill">
          <div className="state">
            <span className="state-icon err">
              {invalid ? (
                <QrCode size={26} />
              ) : (
                <WifiOff size={26} />
              )}
            </span>

            <h3>
              {invalid
                ? 'This QR code isn’t active'
                : 'Couldn’t load this page'}
            </h3>

            <p>
              {invalid
                ? 'It may have been replaced or turned off. Please ask the staff for their current QR code.'
                : page.message}
            </p>

            {!invalid && (
              <Button
                variant="soft"
                onClick={load}
              >
                Try again
              </Button>
            )}
          </div>
        </div>
      </Frame>
    );
  }

  if (phase === 'copied') {
    return (
      <Frame className="customer">
        <div className="done">
          <span
            className={`done-badge ${
              copyOk ? '' : 'warn'
            }`}
          >
            <CheckCircle2 size={40} />
          </span>

          <h1>
            {copyOk
              ? 'Review copied!'
              : 'Almost there'}
          </h1>

          {copyOk ? (
            <p>
              Paste it into the review box on Google.
              <br />
              You’re being redirected now…
            </p>
          ) : (
            <Banner tone="warn">
              We couldn’t copy it automatically. Press
              and hold the text below to copy it, then
              continue.
            </Banner>
          )}

          <blockquote className="done-text">
            {chosenText}
          </blockquote>

          <div className="stack w100">
            <Button
              variant="soft"
              block
              icon={Copy}
              onClick={copyAgain}
            >
              Copy again
            </Button>

            <Button
              block
              size="lg"
              icon={ExternalLink}
              onClick={() => {
                clearTimeout(timerRef.current);

                sessionP.current.then((t) =>
                  goToGoogle(redirectUrl, t)
                );
              }}
            >
              Open Google Reviews
            </Button>
          </div>

          {copyOk && (
            <Loader2
              className="spin muted-icon"
              size={18}
            />
          )}
        </div>
      </Frame>
    );
  }

  const activeItems = aiMode
    ? aiItems
    : manualItems;

  const hasActiveItems =
    activeItems.length > 0;

  const canSend =
    reviewText.trim().length > 0;

  return (
    <Frame className="customer">
      <header className="cust-head">
        <Avatar
          name={company.name}
          src={company.logoUrl}
          size={44}
        />

        <div className="cust-head-main">
          <h2>{company.name}</h2>
          <p>Share your experience</p>
        </div>
      </header>

      <section className="cust-rate">
        <h1>How was your experience?</h1>

        <div
          className="star-row"
          role="radiogroup"
          aria-label="Your rating"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} star${
                n > 1 ? 's' : ''
              }`}
              className={`star-btn ${
                n <= rating ? 'on' : ''
              }`}
              onClick={() => pickRating(n)}
            >
              <Star
                size={24}
                strokeWidth={1.8}
                fill={
                  n <= rating
                    ? 'currentColor'
                    : 'none'
                }
              />
            </button>
          ))}
        </div>

        <p className="star-hint">
          {rating
            ? LABELS[rating]
            : 'Tap a star to see review ideas'}
        </p>
      </section>

      <section className="cust-body no-scrollbar">
        {!rating && (
          <div className="ghost-card">
            <Star size={22} />
            <p>
              Pick a rating and we’ll suggest what
              you could write.
            </p>
          </div>
        )}

        {rating > 0 && (
          <>
            <div className="sug-title">
              <h3>
                {aiMode ? (
                  <>
                    <Sparkles size={13} />
                    AI suggestions
                  </>
                ) : (
                  'Suggestions'
                )}
              </h3>

              <div className="sug-actions">
                {aiMode && (
                  <button
                    type="button"
                    className="icon-btn-sm"
                    aria-label="New AI ideas"
                    disabled={aiLoading}
                    onClick={() =>
                      loadAi(rating, {
                        force: true,
                      })
                    }
                  >
                    <RefreshCw
                      size={13}
                      className={
                        aiLoading ? 'spin' : ''
                      }
                    />
                  </button>
                )}

                <button
                  type="button"
                  className={`ai-toggle-btn ${
                    aiMode ? 'on' : ''
                  }`}
                  onClick={toggleAi}
                >
                  {aiMode ? (
                    'Suggestions'
                  ) : (
                    <>
                      <Sparkles size={13} />
                      Generate with AI
                    </>
                  )}
                </button>
              </div>
            </div>

            {!aiMode && sugLoading && (
              <div
                className="skeleton tall"
                aria-busy="true"
              />
            )}

            {!aiMode &&
              !sugLoading &&
              sugError && (
                <div className="state">
                  <h3>
                    Couldn’t load suggestions
                  </h3>

                  <p>{sugError}</p>

                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() =>
                      pickRating(rating)
                    }
                  >
                    Try again
                  </Button>
                </div>
              )}

            {!aiMode &&
              !sugLoading &&
              !sugError &&
              sugs &&
              sugs.length === 0 && (
                <p className="ai-hint">
                  No ready-made reviews for this
                  rating. Write your own below, or try
                  Generate with AI.
                </p>
              )}

            {!aiMode &&
              !sugLoading &&
              manualItems.length > 0 && (
                <SuggestionCarousel
                  items={manualItems}
                  rating={rating}
                  onIndexChange={onManualIndex}
                  label="Suggestion"
                />
              )}

            {aiMode && aiLoading && (
              <div
                className="skeleton tall"
                aria-busy="true"
                aria-label="Generating AI reviews"
              />
            )}

            {aiMode &&
              !aiLoading &&
              aiError && (
                <div className="ai-error">
                  <p>{aiError}</p>

                  <Button
                    variant="soft"
                    size="sm"
                    onClick={() =>
                      loadAi(rating, {
                        force: true,
                      })
                    }
                  >
                    Try again
                  </Button>
                </div>
              )}

            {aiMode &&
              !aiLoading &&
              !aiError &&
              aiItems.length > 0 && (
                <SuggestionCarousel
                  items={aiItems}
                  rating={rating}
                  onIndexChange={onAiIndex}
                  label="AI suggestion"
                />
              )}

            <div className="review-box">
              <label
                htmlFor="review-text"
                className="review-box-label"
              >
                Your review
              </label>

              <textarea
                id="review-text"
                className="input review-text"
                rows={3}
                value={reviewText}
                onChange={onTextChange}
                maxLength={MAX_REVIEW_CHARS}
                placeholder={
                  hasActiveItems
                    ? 'Swipe a suggestion above, or write your own…'
                    : 'Write your review…'
                }
              />

              <span className="review-count">
                {reviewText.length}/
                {MAX_REVIEW_CHARS}
              </span>
            </div>
          </>
        )}
      </section>

      <footer className="cust-foot">
        {actionError && (
          <p className="field-error center">
            {actionError}
          </p>
        )}

        <Button
          size="lg"
          block
          loading={busy}
          disabled={!canSend}
          onClick={sendReview}
        >
          Send Review
        </Button>
      </footer>
    </Frame>
  );
}