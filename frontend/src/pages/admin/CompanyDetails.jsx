import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Pencil, Power, KeyRound, Trash2, Mail, Phone, MapPin, Globe, Link2, UserRound, Hash, Users, Star, ScanLine, Store } from 'lucide-react';
import Screen from '../../components/Screen';
import ConfirmSheet from '../../components/ConfirmSheet';
import CredentialsSheet from '../../components/CredentialsSheet';
import { Async, Avatar, Card, StatusPill, Tile, Section, ActionRow, InfoRow, IconButton, Banner, Pill, LoadingBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getCompany, setCompanyStatus, resetCompanyPassword, deleteCompany, getCompanyEmployees } from '../../api/adminApi';
import { useToast } from '../../context/ToastContext';
import { num, formatDate } from '../../utils/format';

export default function CompanyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => getCompany(id), [id]);
  const emp = useFetch(() => getCompanyEmployees(id), [id]);
  const [sheet, setSheet] = useState(null); // 'status' | 'reset' | 'delete'
  const [creds, setCreds] = useState(null);

  const c = data?.company;

  return (
    <Screen
      title="Company"
      back="/admin/companies"
      right={c && <IconButton icon={Pencil} label="Edit company" onClick={() => navigate(`/admin/companies/${id}/edit`)} />}
    >
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
        {c && (
          <>
            <Card className="hero-card">
              <Avatar name={c.name} src={c.logoUrl} size={64} />
              <div className="hero-main">
                <h2>{c.name}</h2>
                <span className="muted">{[c.businessType, c.category].filter(Boolean).join(', ') || 'Business'}</span>
                <div className="pill-row"><StatusPill active={c.isActive} /><Pill tone="info">{c.companyCode}</Pill></div>
              </div>
            </Card>

            {!c.googleReviewUrl && (
              <Banner tone="warn">No Google review link yet. Customers cannot start a review until one is added.</Banner>
            )}

            <div className="tile-grid three">
              <Tile label="Staff" value={num(data.stats?.employeeCount)} icon={Users} tone="green" />
              <Tile label="Reviews" value={num(data.stats?.reviewCount)} icon={Star} tone="amber" />
              <Tile label="Sessions" value={num(data.stats?.sessionCount)} icon={ScanLine} tone="violet" />
            </div>

            <Section title="Details">
              <Card className="info-card">
                <InfoRow icon={Hash} label="Login ID" value={c.loginId} />
                <InfoRow icon={Mail} label="Email" value={c.email} />
                <InfoRow icon={Phone} label="Phone" value={c.phone} />
                <InfoRow icon={MapPin} label="Address" value={c.address} />
                <InfoRow icon={Globe} label="Website" value={c.website} />
                <InfoRow icon={Link2} label="Google review link" value={c.googleReviewUrl} />
                <InfoRow icon={UserRound} label="Owner" value={[c.ownerName, c.ownerEmail, c.ownerPhone].filter(Boolean).join('\n')} />
                <InfoRow icon={Store} label="Created" value={formatDate(c.createdAt)} />
              </Card>
            </Section>

            <Section title="Employees">
              {emp.loading && !emp.data ? <LoadingBlock rows={2} /> : emp.error && !emp.data ? (
                <Banner tone="err" action={<button type="button" className="link-btn" onClick={emp.reload}>Retry</button>}>{emp.error}</Banner>
              ) : emp.data?.employees?.length ? (
                <div className="list">
                  {emp.data.employees.map((e) => (
                    <div key={e._id} className="row">
                      <Avatar name={e.name} size={38} />
                      <span className="row-main">
                        <span className="row-title">{e.name}</span>
                        <span className="row-sub">{e.designation || 'Employee'}</span>
                      </span>
                      <StatusPill active={e.isActive} />
                    </div>
                  ))}
                </div>
              ) : <p className="muted pad-s">No employees added yet.</p>}
            </Section>

            <Section title="Manage">
              <div className="list">
                <ActionRow icon={Power} tone={c.isActive ? 'amber' : 'green'} title={c.isActive ? 'Deactivate company' : 'Activate company'} sub={c.isActive ? 'Blocks sign-in and customer QR pages' : 'Allow sign-in again'} onClick={() => setSheet('status')} />
                <ActionRow icon={KeyRound} title="Reset password" sub="Generate a new temporary password" onClick={() => setSheet('reset')} />
                <ActionRow icon={Trash2} danger title="Delete company" sub="Removes employees, QR codes and reviews" onClick={() => setSheet('delete')} />
              </div>
            </Section>
          </>
        )}
      </Async>

      <ConfirmSheet
        open={sheet === 'status'}
        onClose={() => setSheet(null)}
        title={c?.isActive ? 'Deactivate company?' : 'Activate company?'}
        message={c?.isActive ? `${c?.name} and all its employees will be signed out and its QR codes will stop working until you activate it again.` : `${c?.name} will be able to sign in again and its QR codes will work.`}
        confirmLabel={c?.isActive ? 'Deactivate' : 'Activate'}
        danger={c?.isActive}
        onConfirm={async () => {
          await setCompanyStatus(id, !c.isActive);
          toast.success(c.isActive ? 'Company deactivated' : 'Company activated');
          reload();
        }}
      />
      <ConfirmSheet
        open={sheet === 'reset'}
        onClose={() => setSheet(null)}
        title="Reset password?"
        message="A new temporary password is generated and shown once. The old password stops working immediately."
        confirmLabel="Reset password"
        onConfirm={async () => {
          const r = await resetCompanyPassword(id);
          setCreds(r);
        }}
      />
      <ConfirmSheet
        open={sheet === 'delete'}
        onClose={() => setSheet(null)}
        title="Delete company?"
        message={`This permanently deletes ${c?.name || 'this company'} together with all employees, QR codes, suggestions and review history. This cannot be undone.`}
        confirmLabel="Delete forever"
        danger
        onConfirm={async () => {
          await deleteCompany(id);
          toast.success('Company deleted');
          navigate('/admin/companies', { replace: true });
        }}
      />
      <CredentialsSheet
        open={!!creds}
        onClose={() => setCreds(null)}
        title="Password reset"
        intro="Share this temporary password with the business owner."
        loginId={c?.loginId}
        password={creds?.generatedPassword}
      />
    </Screen>
  );
}
