import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QrCode } from 'lucide-react';
import Screen from '../../components/Screen';
import CredentialsSheet from '../../components/CredentialsSheet';
import { Field, Button, Card, Banner, Async } from '../../components/ui';
import { createEmployee, getEmployee, updateEmployee } from '../../api/companyApi';
import { errMsg } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import useFetch from '../../hooks/useFetch';
import { isEmail } from '../../utils/format';

const cleanPhoneDigits = (v) => v.replace(/^\s+/, '').replace(/\D/g, '').slice(0, 10);

export default function EmployeeForm() {
  const { id } = useParams();
  const editing = !!id;
  const { data, loading, error, reload } = useFetch(() => (editing ? getEmployee(id) : Promise.resolve({})), [id]);

  return (
    <Screen
      title={editing ? 'Edit employee' : 'Add employee'}
      subtitle={editing ? undefined : 'A login and QR code are created automatically'}
      back={editing ? `/company/employees/${id}` : '/company/employees'}
    >
      {editing ? (
        <Async data={data?.employee ? data : null} loading={loading} error={error} onRetry={reload} rows={3}>
          {data?.employee && <Body editing id={id} initial={data.employee} />}
        </Async>
      ) : <Body />}
    </Screen>
  );
}

function Body({ editing = false, id, initial }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    name: initial?.name || '', designation: initial?.designation || '', email: initial?.email || '', phone: initial?.phone || '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const set = (k) => (e) => {
    let value = e.target.value;
    if (k === 'phone') value = cleanPhoneDigits(value);
    else if (typeof value === 'string') value = value.replace(/^\s+/, '');
    setForm((f) => ({ ...f, [k]: value }));
  };

  const submit = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!form.name.trim()) e.name = 'Employee name is required';
    if (form.email.trim() && !isEmail(form.email.trim())) e.email = 'Enter a valid email';
    if (form.phone && form.phone.length !== 10) e.phone = 'Enter a 10-digit phone number';
    setErrors(e);
    setApiError('');
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      const body = { name: form.name.trim(), designation: form.designation.trim(), email: form.email.trim(), phone: form.phone.trim() };
      if (editing) {
        await updateEmployee(id, body);
        toast.success('Employee updated');
        navigate(`/company/employees/${id}`);
      } else {
        setCreated(await createEmployee(body));
      }
    } catch (err) {
      setApiError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const empId = created?.employee?._id;

  return (
    <form onSubmit={submit} className="form" noValidate>
      {apiError && <Banner tone="err">{apiError}</Banner>}
      <Card>
        <Field label="Full name" required value={form.name} onChange={set('name')} error={errors.name} autoComplete="off" />
        <Field label="Role or designation" value={form.designation} onChange={set('designation')} placeholder="Waiter, Bartender, Manager…" />
        <Field label="Email" type="email" inputMode="email" value={form.email} onChange={set('email')} error={errors.email} />
        <Field label="Phone" type="tel" inputMode="tel" value={form.phone} onChange={set('phone')} error={errors.phone} hint={!errors.phone ? '10-digit mobile number' : undefined} />
      </Card>
      <div className="form-actions">
        <Button type="submit" size="lg" block loading={busy}>{editing ? 'Save changes' : 'Add employee'}</Button>
      </div>

      <CredentialsSheet
        open={!!created}
        onClose={() => navigate(`/company/employees/${empId}`, { replace: true })}
        title="Employee added"
        intro={`Share these sign-in details with ${created?.employee?.name || 'the employee'}. Their QR code is ready.`}
        loginId={created?.credentials?.loginId}
        password={created?.credentials?.password}
        actions={<Button variant="soft" block icon={QrCode} onClick={() => navigate(`/company/employees/${empId}/qr`, { replace: true })}>Open QR code</Button>}
      />
    </form>
  );
}
