import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import Screen from '../../components/Screen';
import PasswordForm from '../../components/PasswordForm';
import { Button, Banner } from '../../components/ui';
import { useRoleSession } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

// Used for company + employee. Forced when the backend reports mustChangePassword.
export default function ChangePasswordPage({ role }) {
  const { user, updateUser, logout } = useRoleSession(role);
  const navigate = useNavigate();
  const toast = useToast();
  const forced = !!user?.mustChangePassword;

  return (
    <Screen
      title={forced ? 'Set a new password' : 'Change password'}
      subtitle={forced ? 'Replace the temporary password to continue' : undefined}
      back={forced ? undefined : `/${role}/profile`}
    >
      {forced && (
        <Banner tone="info" icon={ShieldCheck}>
          You signed in with a temporary password. Choose your own before using the app.
        </Banner>
      )}
      <PasswordForm
        role={role}
        onDone={() => {
          updateUser({ mustChangePassword: false });
          toast.success('Password updated');
          navigate(`/${role}`, { replace: true });
        }}
      />
      {forced && <Button variant="ghost" block onClick={logout}>Sign out</Button>}
    </Screen>
  );
}
