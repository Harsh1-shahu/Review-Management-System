import { useState } from 'react';
import { LogOut, KeyRound, Mail, Hash, Globe, UserRound, Store } from 'lucide-react';
import Screen from '../../components/Screen';
import { Async, Avatar, Button, Card, Field, Section, ActionRow, InfoRow, Banner } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getProfile, updateProfile } from '../../api/companyApi';
import { errMsg } from '../../api/axios';
import { useRoleSession } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { isUrl } from '../../utils/format';
import { refreshBrand } from '../../components/TopBar';

export default function Profile() {
  const { logout } = useRoleSession('company');
  const { data, loading, error, reload } = useFetch(getProfile);

  return (
    <Screen title="Settings" subtitle="Business profile and sign-in">
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
        {data?.company && <ProfileForm company={data.company} onSaved={reload} />}
      </Async>
      <Section title="Account">
        <div className="list">
          <ActionRow icon={KeyRound} title="Change password" to="/company/change-password" />
          <ActionRow icon={LogOut} danger title="Sign out" onClick={logout} end={<span />} />
        </div>
      </Section>
    </Screen>
  );
}

function ProfileForm({ company, onSaved }) {
  const { updateUser } = useRoleSession('company');
  const toast = useToast();
  const [form, setForm] = useState({
    name: company.name || '', phone: company.phone || '', address: company.address || '',
    googleReviewUrl: company.googleReviewUrl || '', logoUrl: company.logoUrl || '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!form.name.trim()) e.name = 'Business name is required';
    if (form.googleReviewUrl.trim() && !isUrl(form.googleReviewUrl.trim())) e.googleReviewUrl = 'Enter a full link starting with https://';
    if (form.logoUrl.trim() && !isUrl(form.logoUrl.trim())) e.logoUrl = 'Enter a full link starting with https://';
    setErrors(e);
    setApiError('');
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, v.trim()]));
      const res = await updateProfile(body);
      updateUser({ name: res.company.name, googleReviewUrl: res.company.googleReviewUrl, logoUrl: res.company.logoUrl });
      refreshBrand();
      toast.success('Profile saved');
      onSaved();
    } catch (err) {
      setApiError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card className="hero-card">
        <Avatar name={form.name} src={form.logoUrl} size={64} />
        <div className="hero-main">
          <h2>{company.name}</h2>
          <span className="muted">{[company.businessType, company.category].filter(Boolean).join(', ') || 'Your business'}</span>
        </div>
      </Card>

      {!company.googleReviewUrl && <Banner tone="warn">Add your Google review link below. Customers cannot start a review without it.</Banner>}

      <form onSubmit={submit} className="form" noValidate>
        {apiError && <Banner tone="err">{apiError}</Banner>}
        <Card>
          <h3 className="card-title">Business profile</h3>
          <Field label="Business name" required value={form.name} onChange={set('name')} error={errors.name} />
          <Field label="Phone" type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} />
          <Field label="Address" textarea rows={2} value={form.address} onChange={set('address')} />
          <Field label="Logo URL" type="url" inputMode="url" value={form.logoUrl} onChange={set('logoUrl')} error={errors.logoUrl} placeholder="https://" hint="Shown to customers on the review page" />
          <Field label="Google review link" type="url" inputMode="url" value={form.googleReviewUrl} onChange={set('googleReviewUrl')} error={errors.googleReviewUrl} placeholder="https://search.google.com/local/writereview?placeid=…" hint="Where customers are sent after choosing a review" />
          <Button type="submit" size="lg" block loading={busy}>Save changes</Button>
        </Card>
      </form>

      <Section title="Registered details">
        <Card className="info-card">
          <InfoRow icon={Hash} label="Login ID" value={company.loginId} />
          <InfoRow icon={Store} label="Company code" value={company.companyCode} />
          <InfoRow icon={Mail} label="Email" value={company.email} />
          <InfoRow icon={Globe} label="Website" value={company.website} />
          <InfoRow icon={UserRound} label="Owner" value={[company.ownerName, company.ownerEmail, company.ownerPhone].filter(Boolean).join('\n')} />
          <p className="muted small note">Login ID, owner and registration details are managed by the administrator.</p>
        </Card>
      </Section>
    </>
  );
}
