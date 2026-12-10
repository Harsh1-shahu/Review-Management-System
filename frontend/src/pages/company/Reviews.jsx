import { useState } from 'react';
import { Star, Link2, Check } from 'lucide-react';
import Screen from '../../components/Screen';
import PagedList from '../../components/PagedList';
import ReviewsTabs from '../../components/ReviewsTabs';
import BottomSheet from '../../components/BottomSheet';
import { Chips, Field, Stars, Pill, Async, Avatar, Banner } from '../../components/ui';
import usePaged from '../../hooks/usePaged';
import useFetch from '../../hooks/useFetch';
import { listReviews, getReview } from '../../api/reviewApi';
import { listAllEmployees } from '../../api/companyApi';
import { formatDateTime, timeAgo } from '../../utils/format';

const RATINGS = [{ value: 'all', label: 'All' }, ...[5, 4, 3, 2, 1].map((r) => ({ value: r, label: `${r}★` }))];

export default function Reviews() {
  const [rating, setRating] = useState('all');
  const [employeeId, setEmployeeId] = useState('');
  const [openId, setOpenId] = useState(null);
  const employees = useFetch(listAllEmployees);

  const paged = usePaged(
    async (page) => {
      const d = await listReviews({ page, limit: 15, rating: rating === 'all' ? undefined : rating, employeeId: employeeId || undefined });
      return { items: d.history, pagination: d.pagination };
    },
    [rating, employeeId]
  );
  const filtered = rating !== 'all' || employeeId;

  return (
    <Screen title="Reviews" subtitle="Everything sent on to Google">
      <ReviewsTabs />
      <Chips options={RATINGS} value={rating} onChange={setRating} />
      {employees.data?.length > 1 && (
        <Field select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} aria-label="Filter by employee">
          <option value="">All employees</option>
          {employees.data.map((e) => <option key={e._id} value={e._id}>{e.name}</option>)}
        </Field>
      )}
      <PagedList
        paged={paged}
        empty={{ icon: Star, title: filtered ? 'No reviews match' : 'No reviews yet', text: filtered ? 'Try another rating or employee.' : 'Reviews show up here after a customer picks a suggestion and continues to Google.' }}
      >
        {(h) => (
          <button key={h._id} type="button" className="card pad review-card" onClick={() => setOpenId(h._id)}>
            <div className="row-line">
              <Stars value={h.rating} size={15} />
              <span className="muted small">{timeAgo(h.createdAt)}</span>
            </div>
            <p className="review-snippet">{h.suggestionText || h.suggestionId?.text || 'Review recorded'}</p>
            <div className="row-line">
              <span className="by"><Avatar name={h.employeeId?.name || '?'} size={22} square={false} />{h.employeeId?.name || 'Removed employee'}</span>
              {h.googleRedirected && <Pill tone="ok">Sent to Google</Pill>}
            </div>
          </button>
        )}
      </PagedList>
      <ReviewSheet id={openId} onClose={() => setOpenId(null)} />
    </Screen>
  );
}

function ReviewSheet({ id, onClose }) {
  const { data, loading, error, reload } = useFetch(() => (id ? getReview(id) : Promise.resolve(null)), [id]);
  const h = data?.history;
  const s = h?.reviewSessionId;
  const steps = s && [
    ['Customer scanned the QR', s.startedAt],
    ['Chose a suggestion', s.suggestionSelectedAt],
    ['Copied the review', s.copiedAt],
    ['Sent to Google', s.googleRedirectedAt],
    ['Flow completed', s.completedAt],
  ];

  return (
    <BottomSheet open={!!id} onClose={onClose} title="Review details">
      {id && (
        <Async data={h ? data : null} loading={loading} error={error} onRetry={reload} rows={3}>
          {h && (
            <>
              <div className="row-line"><Stars value={h.rating} size={20} /><span className="muted small">{formatDateTime(h.createdAt)}</span></div>
              <p className="review-full">{h.suggestionText || h.suggestionId?.text}</p>
              <div className="info-card">
                <div className="info-row">
                  <Link2 size={18} className="info-icon" />
                  <div className="info-main"><span className="info-label">QR shared by</span><span className="info-value">{h.employeeId?.name || 'Removed employee'}{h.employeeId?.designation ? `, ${h.employeeId.designation}` : ''}</span></div>
                </div>
              </div>
              {steps && (
                <ol className="timeline">
                  {steps.map(([label, at]) => (
                    <li key={label} className={at ? 'done' : ''}>
                      <span className="dot">{at && <Check size={12} />}</span>
                      <span className="tl-label">{label}</span>
                      <span className="muted small">{at ? formatDateTime(at) : 'Not recorded'}</span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          )}
        </Async>
      )}
    </BottomSheet>
  );
}
