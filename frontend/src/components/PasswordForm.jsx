import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Field, Button, Banner } from './ui';
import { changePassword } from '../api/authApi';
import { errMsg } from '../api/axios';

export default function PasswordForm({ role, onDone, submitLabel = 'Update password' }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.currentPassword) next.currentPassword = 'Enter your current password';
    if (form.newPassword.length < 6) next.newPassword = 'Use at least 6 characters';
    else if (form.newPassword === form.currentPassword) next.newPassword = 'Choose a different password';
    if (form.confirm !== form.newPassword) next.confirm = 'Passwords do not match';
    setErrors(next);
    setApiError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      await changePassword(role, { currentPassword: form.currentPassword, newPassword: form.newPassword });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      onDone?.();
    } catch (err) {
      setApiError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="form" noValidate>
      {apiError && <Banner tone="err">{apiError}</Banner>}
      <Field label="Current password" icon={Lock} password autoComplete="current-password" value={form.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} />
      <Field label="New password" icon={Lock} password autoComplete="new-password" value={form.newPassword} onChange={set('newPassword')} error={errors.newPassword} hint="At least 6 characters" />
      <Field label="Confirm new password" icon={Lock} password autoComplete="new-password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
      <Button type="submit" block size="lg" loading={busy}>{submitLabel}</Button>
    </form>
  );
}
