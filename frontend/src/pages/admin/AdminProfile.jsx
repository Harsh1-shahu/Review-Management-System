import { LogOut, Mail } from 'lucide-react';
import Screen from '../../components/Screen';
import PasswordForm from '../../components/PasswordForm';
import { Async, Card, Avatar, Button, Section, InfoRow } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { me } from '../../api/authApi';
import { useRoleSession } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function AdminProfile() {
  const { logout } = useRoleSession('admin');
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => me('admin'));
  const admin = data?.admin;

  return (
    <Screen title="Profile" subtitle="Master admin account">
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={2}>
        {admin && (
          <Card className="hero-card">
            <Avatar name={admin.name} size={64} />
            <div className="hero-main">
              <h2>{admin.name}</h2>
              <InfoRow icon={Mail} label="Email" value={admin.email} />
            </div>
          </Card>
        )}
      </Async>

      <Section title="Change password">
        <Card><PasswordForm role="admin" onDone={() => toast.success('Password updated')} /></Card>
      </Section>

      <Button variant="soft" block icon={LogOut} onClick={logout}>Sign out</Button>
    </Screen>
  );
}
