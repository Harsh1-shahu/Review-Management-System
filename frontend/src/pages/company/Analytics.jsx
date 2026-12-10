import { Star, TrendingUp, Trophy } from 'lucide-react';
import Screen from '../../components/Screen';
import ReviewsTabs from '../../components/ReviewsTabs';
import { Async, Card, Tile, Bars, Stars, Avatar, EmptyState, Section } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getReviewStats, getSessionStats } from '../../api/reviewApi';
import { num, avg } from '../../utils/format';

export default function Analytics() {
  const { data, loading, error, reload } = useFetch(async () => {
    const [reviews, sessions] = await Promise.all([getReviewStats(), getSessionStats()]);
    return { reviews, sessions };
  });
  const r = data?.reviews;
  const s = data?.sessions;

  return (
    <Screen title="Analytics" subtitle="How your QR reviews are performing">
      <ReviewsTabs />
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
        {data && (
          <>
            <div className="tile-grid">
              <Tile label="Total reviews" value={num(r.totalReviews)} icon={Star} tone="amber" />
              <Tile label="Average rating" value={r.totalReviews ? avg(r.averageRating) : '—'} icon={TrendingUp} tone="green" sub={r.totalReviews ? <Stars value={r.averageRating} size={13} /> : 'No reviews yet'} />
            </div>

            <Card>
              <h3 className="card-title">Rating distribution</h3>
              {r.totalReviews ? (
                <Bars items={[...r.ratingBreakdown].sort((a, b) => b.rating - a.rating).map((x) => ({ label: `${x.rating}★`, value: x.count }))} />
              ) : <p className="muted">No ratings yet.</p>}
            </Card>

            <Card>
              <h3 className="card-title">Customer journey</h3>
              {s.totalSessions ? (
                <Bars
                  tone="brand"
                  items={[
                    { label: 'Started', value: s.totalSessions },
                    { label: 'Picked', value: s.suggestionSelectedSessions },
                    { label: 'Google', value: s.googleRedirectedSessions },
                    { label: 'Done', value: s.completedSessions },
                  ]}
                />
              ) : <p className="muted">Sessions appear after customers start a review.</p>}
              <p className="muted small note">Started: chose a star rating. Picked: chose a suggestion. Google: sent to your Google review page. Done: finished the flow.</p>
            </Card>

            <Section title="Top employees">
              {r.topEmployees?.length ? (
                <div className="list">
                  {r.topEmployees.map((e, i) => (
                    <div className="row" key={e.employeeId}>
                      <span className="rank">{i + 1}</span>
                      <Avatar name={e.employeeName} size={38} />
                      <span className="row-main">
                        <span className="row-title">{e.employeeName}</span>
                        <span className="row-sub">{e.count} {e.count === 1 ? 'review' : 'reviews'}</span>
                      </span>
                      <span className="score"><Star size={14} fill="currentColor" />{avg(e.avgRating)}</span>
                    </div>
                  ))}
                </div>
              ) : <EmptyState icon={Trophy} title="No data yet" text="Employees with reviews appear here, ranked by how many reviews their QR brought in." />}
            </Section>
          </>
        )}
      </Async>
    </Screen>
  );
}
