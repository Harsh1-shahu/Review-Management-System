import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Screen from '../../components/Screen';
import CredentialsSheet from '../../components/CredentialsSheet';
import { ImagePlus } from 'lucide-react';
import { Field, Button, Card, Banner, Async, Avatar } from '../../components/ui';
import { createCompany, getCompany, updateCompany } from '../../api/adminApi';
import { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import { compact, isEmail, isUrl } from '../../utils/format';

// Local logo upload needs POST /admin/companies/logo-upload on the backend (see adminApi.js).
const UPLOAD_ENABLED = import.meta.env.VITE_LOGO_UPLOAD === 'true';
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

const EMPTY = {
  name: '', companyCode: '', loginId: '', email: '', password: '',
  businessType: '', category: '', phone: '', address: '', website: '', logoUrl: '', googleReviewUrl: '',
  ownerName: '', ownerEmail: '', ownerPhone: '',
};

export default function CompanyForm() {
  const { id } = useParams();
  const editing = !!id;
  const { data, loading, error, reload } = useFetch(() => (editing ? getCompany(id) : Promise.resolve({})), [id]);

  if (editing) {
    return (
      <Screen title="Edit company" back={`/admin/companies/${id}`}>
        <Async data={data?.company ? data : null} loading={loading} error={error} onRetry={reload} rows={5}>
          {data?.company && <FormBody editing id={id} initial={data.company} />}
        </Async>
      </Screen>
    );
  }
  return (
    <Screen title="Create company" subtitle="A login is issued for the business" back="/admin/companies">
      <FormBody />
    </Screen>
  );
}

function FormBody({ editing = false, id, initial }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(() => ({ ...EMPTY, ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, initial?.[k] ?? EMPTY[k]])), password: '' }));
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const [logoFile, setLogoFile] = useState(null); // chosen local image (uploaded on save)
  const [logoPreview, setLogoPreview] = useState(initial?.logoUrl || '');
  const blobRef = useRef('');

  const revokeBlob = () => {
    if (blobRef.current) URL.revokeObjectURL(blobRef.current);
    blobRef.current = '';
  };
  useEffect(() => revokeBlob, []);

  const handleLogoFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    if (file.size > MAX_LOGO_BYTES) {
      toast.error('Logo must be smaller than 2 MB');
      return;
    }
    revokeBlob();
    blobRef.current = URL.createObjectURL(file);
    setLogoFile(file);
    setLogoPreview(blobRef.current);
  };

  const clearLogoFile = () => {
    revokeBlob();
    setLogoFile(null);
    setLogoPreview(form.logoUrl.trim());
  };

  useEffect(() => { document.querySelector('.screen')?.scrollTo?.(0, 0); }, []);
  const set = (k) => (e) => {
  let value = e.target.value;

  // Never allow spaces at the beginning
  if (typeof value === 'string') {
    value = value.replace(/^\s+/, '');
  }

  // Phone fields: digits only, maximum 10 digits
  if (k === 'phone' || k === 'ownerPhone') {
    value = value.replace(/\D/g, '').slice(0, 10);
  }

  if (k === 'logoUrl') {
    revokeBlob();
    setLogoFile(null);
    setLogoPreview(value.trim());
  }

  setForm((f) => ({ ...f, [k]: value }));
};

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Company name is required';
    if (!form.companyCode.trim()) e.companyCode = 'Company code is required';
    if (!form.loginId.trim()) e.loginId = 'Login ID is required';
    if (!form.email.trim()) e.email = 'Email is required';
    else if (!isEmail(form.email.trim())) e.email = 'Enter a valid email';
    if (!editing && form.password && form.password.length < 6) e.password = 'Use at least 6 characters';
    if (form.ownerEmail.trim() && !isEmail(form.ownerEmail.trim())) e.ownerEmail = 'Enter a valid email';
    if (form.phone && form.phone.length !== 10) e.phone = 'Enter a 10-digit phone number';
    if (form.ownerPhone && form.ownerPhone.length !== 10) e.ownerPhone = 'Enter a 10-digit phone number';
    if (!logoFile && form.logoUrl.trim() && !isUrl(form.logoUrl.trim())) e.logoUrl = 'Enter a full link starting with https://';
    if (form.googleReviewUrl.trim() && !isUrl(form.googleReviewUrl.trim())) e.googleReviewUrl = 'Enter a full link starting with https://';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    setApiError('');
    if (!validate()) {
      toast.error('Please fix the highlighted fields');
      return;
    }
    setBusy(true);
    try {
      const trimmed = Object.fromEntries(
  Object.entries(form).map(([k, v]) => [
    k,
    typeof v === 'string' && k !== 'password' ? v.trim() : v,
  ])
);

if (editing) {
  const { password, ...body } = trimmed;

  if (logoFile) {
    const formData = new FormData();

    Object.entries(body).forEach(([key, value]) => {
      formData.append(key, value ?? '');
    });

    formData.append('logo', logoFile);

    await updateCompany(id, formData);
  } else {
    await updateCompany(id, body);
  }

  toast.success('Company updated');
  navigate(`/admin/companies/${id}`);
} else {
  if (logoFile) {
    const formData = new FormData();

    Object.entries(trimmed).forEach(([key, value]) => {
      formData.append(key, value ?? '');
    });

    formData.append('logo', logoFile);

    const res = await createCompany(formData);
    setCreated(res);
  } else {
    const res = await createCompany(compact(trimmed));
    setCreated(res);
  }
}
    } catch (err) {
      setApiError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const doneCreated = () => navigate(`/admin/companies/${created.company._id || created.company.id}`, { replace: true });

  return (
    <form onSubmit={submit} className="form" noValidate>
      {apiError && <Banner tone="err">{apiError}</Banner>}

      <Card>
        <h3 className="card-title">Business</h3>
        <Field label="Company name" required value={form.name} onChange={set('name')} error={errors.name} autoComplete="organization" />
        <div className="two">
          <Field label="Company code" required value={form.companyCode} onChange={set('companyCode')} error={errors.companyCode} autoCapitalize="characters" hint="Short and unique" />
          <Field label="Business type" value={form.businessType} onChange={set('businessType')} placeholder="Restaurant" />
        </div>
        <Field label="Category" value={form.category} onChange={set('category')} placeholder="Bar & dining" />
        <Field label="Business email" required type="email" inputMode="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Phone" type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint={!errors.phone ? '10-digit mobile number' : undefined} />
        <Field label="Address" textarea rows={2} value={form.address} onChange={set('address')} />
        <Field label="Website" type="url" inputMode="url" value={form.website} onChange={set('website')} placeholder="https://" />
        <Field label="Logo URL" type="url" inputMode="url" value={form.logoUrl} onChange={set('logoUrl')} error={errors.logoUrl} placeholder="https://" hint="Paste an image link, or choose a local image below." />
        <div className="logo-upload">
          <div className="logo-row">
           <div className="company-logo-preview">
              <Avatar name={form.name || 'Logo'} src={logoPreview} size={56} />
            </div>
            <div className="logo-actions">
              <label className={`btn soft md ${UPLOAD_ENABLED ? '' : 'is-off'}`}>
                <ImagePlus size={18} />
                <span>{logoFile ? 'Change image' : 'Upload image'}</span>
                <input type="file" accept="image/*" hidden disabled={!UPLOAD_ENABLED} onChange={handleLogoFile} />
              </label>
              {logoFile && <button type="button" className="link-btn" onClick={clearLogoFile}>Remove</button>}
            </div>
          </div>
          <p className="field-hint">
            {UPLOAD_ENABLED
              ? (logoFile ? `${logoFile.name} will be uploaded when you save.` : 'PNG or JPG, up to 2 MB.')
              : 'Local upload is not enabled on the server yet. Use a Logo URL for now.'}
          </p>
        </div>
      </Card>

      <Card>
        <h3 className="card-title">Google reviews</h3>
        <Field label="Google review link" type="url" inputMode="url" value={form.googleReviewUrl} onChange={set('googleReviewUrl')} error={errors.googleReviewUrl} placeholder="https://search.google.com/local/writereview?placeid=…" hint="Customers are sent here after choosing a review. Required for the QR flow to work." />
      </Card>

      <Card>
        <h3 className="card-title">Owner</h3>
        <Field label="Owner name" value={form.ownerName} onChange={set('ownerName')} />
        <Field label="Owner email" type="email" inputMode="email" value={form.ownerEmail} onChange={set('ownerEmail')} error={errors.ownerEmail} />
        <Field label="Owner phone" type="tel" inputMode="tel" value={form.ownerPhone} onChange={set('ownerPhone')} error={errors.ownerPhone} />
      </Card>

      <Card>
        <h3 className="card-title">Sign-in</h3>
        <Field label="Login ID" required value={form.loginId} onChange={set('loginId')} error={errors.loginId} autoCapitalize="none" />
        {!editing && (
          <Field label="Password" password value={form.password} onChange={set('password')} error={errors.password} autoComplete="new-password" hint="Leave empty to generate one. A generated password must be changed at first sign-in." />
        )}
      </Card>

      <div className="form-actions">
        <Button type="submit" size="lg" block loading={busy}>{editing ? 'Save changes' : 'Create company'}</Button>
      </div>

      <CredentialsSheet
        open={!!created}
        onClose={doneCreated}
        title="Company created"
        intro="Give these sign-in details to the business owner."
        loginId={created?.company?.loginId}
        password={created?.generatedPassword}
        passwordNote="You chose the password yourself, so it isn't shown again."
      />
    </form>
  );
}
