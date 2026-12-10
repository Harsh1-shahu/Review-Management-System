import { Link } from 'react-router-dom';
import { ScanLine, Star, QrCode, Clock, History } from 'lucide-react';
import Screen from '../../components/Screen';
import { Async, Tile, Section, ActionRow, Card, Avatar, Banner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getMyDashboard } from '../../api/employeeApi';
import { useRoleSession } from '../../context/AuthContext';
import { num, timeAgo } from '../../utils/format';

export default function EmployeeHome() {
  const { user } = useRoleSession('employee');
  const { data, loading, error, reload } = useFetch(getMyDashboard);
  const e = data?.employee;

  return (
    <Screen
      title={`Hi, ${(e?.name || user?.name || '').split(' ')[0] || 'there'}`}
      subtitle={data?.company?.name || user?.companyName}
    >
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={3}>
        {data && (
          <>
            {data.qrCode && !data.qrCode.isActive && (
              <Banner tone="warn">Your QR code is inactive. Ask your company admin to reactivate it.</Banner>
            )}
            <Card className="hero-card">
              <Avatar name={e.name} size={64} />
              <div className="hero-main">
                <h2>{e.name}</h2>
                <span className="muted">{e.designation || 'Employee'}</span>
              </div>
            </Card>

            <div className="tile-grid">
              <Tile label="QR scans" value={num(data.stats.scanCount)} icon={ScanLine} tone="violet" sub={`Last ${timeAgo(data.stats.lastScannedAt)}`} />
              <Tile label="Reviews brought in" value={num(data.stats.reviewCount)} icon={Star} tone="amber" sub={`For ${data.company?.name || 'your company'}`} />
            </div>

            <Link to="/employee/qr" className="btn primary lg block"><QrCode size={18} /><span>Show my QR code</span></Link>

            <Section title="Quick actions">
              <div className="list">
                <ActionRow icon={History} tone="green" title="My activity" sub="Reviews linked to your QR code" to="/employee/activity" />
                <ActionRow icon={Clock} tone="amber" title="Profile & password" sub="Your details and sign-in" to="/employee/profile" />
              </div>
            </Section>
          </>
        )}
      </Async>
    </Screen>
  );
}
