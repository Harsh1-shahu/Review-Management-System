import { Star, Users, ScanLine, TrendingUp, UserPlus, MessageSquareText, History, BarChart3, Link2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Screen from '../../components/Screen';
import { Async, Tile, Section, ActionRow, Banner, Card, Bars, Avatar } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getDashboardData } from '../../api/companyApi';
import { useRoleSession } from '../../context/AuthContext';
import { num, avg } from '../../utils/format';

export default function CompanyDashboard() {
  const { user } = useRoleSession('company');
  const { data, loading, error, reload } = useFetch(getDashboardData);
  const company = data?.company;
  const s = data?.stats;

  return (
    <Screen
      title={company?.name || user?.name || 'Dashboard'}
      subtitle="Manage your reviews easily"
    >
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
        {data && (
          <>
            {!company.googleReviewUrl && (
              <Banner tone="warn" icon={Link2} action={<Link className="link-btn" to="/company/profile">Add link</Link>}>
                Add your Google review link so customers can be sent to Google.
              </Banner>
            )}

            <div className="tile-grid">
              <Tile label="Total reviews" value={num(s.totalReviews)} icon={Star} tone="amber" />
              <Tile label="Average rating" value={s.totalReviews ? avg(s.averageRating) : '—'} icon={TrendingUp} tone="green" sub={s.totalReviews ? 'out of 5' : 'No reviews yet'} />
              <Tile label="QR scans" value={num(s.totalScans)} icon={ScanLine} tone="violet" />
              <Tile label="Employees" value={num(s.totalEmployees)} icon={Users} sub={`${num(s.activeEmployees)} active, ${num(s.inactiveEmployees)} inactive`} />
            </div>

            <Card>
              <div className="section-head tight">
                <h3 className="card-title">Rating distribution</h3>
                <Link to="/company/analytics" className="link-btn">Details</Link>
              </div>
              {s.totalReviews ? (
                <Bars items={[5, 4, 3, 2, 1].map((r) => ({ label: `${r}★`, value: s.ratingDistribution[r] || 0 }))} />
              ) : (
                <p className="muted">Ratings appear here after customers complete a review.</p>
              )}
            </Card>
          </>
        )}
      </Async>

      <Section title="Quick actions">
        <div className="list">
          <ActionRow icon={UserPlus} title="Add employee" sub="Creates their login and QR code" to="/company/employees/new" />
          <ActionRow icon={MessageSquareText} tone="amber" title="Review suggestions" sub="Edit what customers can choose from" to="/company/suggestions" />
          <ActionRow icon={History} tone="green" title="Review history" sub="Every review sent to Google" to="/company/reviews" />
          <ActionRow icon={BarChart3} tone="violet" title="Analytics" sub="Ratings, funnel and top employees" to="/company/analytics" />
        </div>
      </Section>
    </Screen>
  );
}
