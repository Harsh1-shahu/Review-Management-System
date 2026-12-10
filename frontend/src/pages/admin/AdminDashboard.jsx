import { Building2, Users, Star, ScanLine, Plus, ListChecks, UserRound } from 'lucide-react';
import Screen from '../../components/Screen';
import { Async, Tile, Section, ActionRow, Card } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getDashboardStats } from '../../api/adminApi';
import { useRoleSession } from '../../context/AuthContext';
import { num, avg } from '../../utils/format';

export default function AdminDashboard() {
  const { user } = useRoleSession('admin');
  const { data, loading, error, reload } = useFetch(getDashboardStats);

  return (
    <Screen
      title={`Welcome, ${user?.name?.split(' ')[0] || 'Admin'}`}
      subtitle="Manage companies and track reviews"
    >
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
        {data && (
          <>
            <div className="tile-grid">
              <Tile label="Companies" value={num(data.totalCompanies)} icon={Building2} sub={`${num(data.activeCompanies)} active`} />
              <Tile label="Employees" value={num(data.totalEmployees)} icon={Users} tone="green" />
              <Tile label="Reviews" value={num(data.totalReviews)} icon={Star} tone="amber" sub={`${avg(data.averageRating)} avg rating`} />
              <Tile label="Review sessions" value={num(data.totalSessions)} icon={ScanLine} tone="violet" sub="Started by customers" />
            </div>
            {data.inactiveCompanies > 0 && (
              <Card className="slim">
                <span className="muted">{num(data.inactiveCompanies)} inactive {data.inactiveCompanies === 1 ? 'company' : 'companies'} cannot sign in.</span>
              </Card>
            )}
          </>
        )}
      </Async>

      <Section title="Quick actions">
        <div className="list">
          <ActionRow icon={Plus} title="Create company" sub="Issue a new login for a business" to="/admin/companies/new" />
          <ActionRow icon={ListChecks} tone="green" title="Manage companies" sub="Search, edit, activate or reset" to="/admin/companies" />
          <ActionRow icon={UserRound} tone="amber" title="Profile & password" sub="Your admin account" to="/admin/profile" />
        </div>
      </Section>
    </Screen>
  );
}
