import { Star } from 'lucide-react';
import Screen from '../../components/Screen';
import PagedList from '../../components/PagedList';
import { Stars, Pill } from '../../components/ui';
import usePaged from '../../hooks/usePaged';
import { getMyActivity } from '../../api/employeeApi';
import { formatDateTime } from '../../utils/format';

export default function EmployeeActivity() {
  const paged = usePaged(async (page) => {
    const d = await getMyActivity({ page, limit: 15 });
    return { items: d.history, pagination: d.pagination };
  });

  return (
    <Screen title="Activity" subtitle={paged.loading ? ' ' : `${paged.total} ${paged.total === 1 ? 'review' : 'reviews'} from your QR`}>
      <PagedList paged={paged} empty={{ icon: Star, title: 'No reviews yet', text: 'When a customer scans your QR code and continues to Google, it appears here.' }}>
        {(h) => (
          <article key={h._id} className="card pad review-card static">
            <div className="row-line">
              <Stars value={h.rating} size={15} />
              <span className="muted small">{formatDateTime(h.createdAt)}</span>
            </div>
            <p className="review-snippet">{h.suggestionText || h.suggestionId?.text || 'Review recorded'}</p>
            {h.googleRedirected && <div className="row-line"><Pill tone="ok">Sent to Google</Pill></div>}
          </article>
        )}
      </PagedList>
    </Screen>
  );
}
