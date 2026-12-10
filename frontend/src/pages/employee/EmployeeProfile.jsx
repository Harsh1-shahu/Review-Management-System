import { LogOut, KeyRound, Mail, Phone, Hash, Briefcase, Store } from 'lucide-react';
import Screen from '../../components/Screen';
import { Async, Avatar, Card, Section, ActionRow, InfoRow } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getMyProfile } from '../../api/employeeApi';
import { useRoleSession } from '../../context/AuthContext';

export default function EmployeeProfile() {
  const { logout } = useRoleSession('employee');
  const { data, loading, error, reload } = useFetch(getMyProfile);
  const e = data?.employee;

  return (
    <Screen title="Profile" subtitle="Your details">
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={3}>
        {e && (
          <>
            <Card className="hero-card">
              <Avatar name={e.name} size={64} />
              <div className="hero-main">
                <h2>{e.name}</h2>
                <span className="muted">{e.designation || 'Employee'}</span>
              </div>
            </Card>
            <Card className="info-card">
              <InfoRow icon={Store} label="Company" value={data.company?.name} />
              <InfoRow icon={Briefcase} label="Designation" value={e.designation} />
              <InfoRow icon={Hash} label="Login ID" value={e.loginId} />
              <InfoRow icon={Mail} label="Email" value={e.email} />
              <InfoRow icon={Phone} label="Phone" value={e.phone} />
            </Card>
          </>
        )}
      </Async>
      <Section title="Account">
        <div className="list">
          <ActionRow icon={KeyRound} title="Change password" to="/employee/change-password" />
          <ActionRow icon={LogOut} danger title="Sign out" onClick={logout} end={<span />} />
        </div>
      </Section>
    </Screen>
  );
}
