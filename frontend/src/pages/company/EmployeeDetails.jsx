import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, QrCode, Power, KeyRound, Trash2, Mail, Phone, Hash, Briefcase, ScanLine, Star, Clock } from 'lucide-react';
import Screen from '../../components/Screen';
import ConfirmSheet from '../../components/ConfirmSheet';
import CredentialsSheet from '../../components/CredentialsSheet';
import { Async, Avatar, Card, StatusPill, Tile, Section, ActionRow, InfoRow, IconButton, Stars, LoadingBlock } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getEmployee, setEmployeeStatus, resetEmployeeLogin, deleteEmployee } from '../../api/companyApi';
import { getEmployeeReviews } from '../../api/reviewApi';
import { useToast } from '../../context/ToastContext';
import { num, timeAgo, formatDateTime } from '../../utils/format';

export default function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(() => getEmployee(id), [id]);
  const recent = useFetch(() => getEmployeeReviews(id, { limit: 5 }), [id]);
  const [sheet, setSheet] = useState(null);
  const [creds, setCreds] = useState(null);
  const e = data?.employee;

  return (
    <Screen
      title="Employee"
      back="/company/employees"
      right={e && <IconButton icon={Pencil} label="Edit employee" onClick={() => navigate(`/company/employees/${id}/edit`)} />}
    >
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={4}>
        {e && (
          <>
            <Card className="hero-card">
              <Avatar name={e.name} size={64} />
              <div className="hero-main">
                <h2>{e.name}</h2>
                <span className="muted">{e.designation || 'Employee'}</span>
                <div className="pill-row"><StatusPill active={e.isActive} /></div>
              </div>
            </Card>

            <div className="tile-grid">
              <Tile label="QR scans" value={num(e.scanCount)} icon={ScanLine} tone="violet" sub={`Last ${timeAgo(e.lastScannedAt)}`} />
              <Tile label="Reviews brought in" value={num(data.reviewCount)} icon={Star} tone="amber" />
            </div>

            <Link to={`/company/employees/${id}/qr`} className="btn primary lg block"><QrCode size={18} /><span>View QR code</span></Link>

            <Section title="Details">
              <Card className="info-card">
                <InfoRow icon={Briefcase} label="Designation" value={e.designation} />
                <InfoRow icon={Mail} label="Email" value={e.email} />
                <InfoRow icon={Phone} label="Phone" value={e.phone} />
                <InfoRow icon={Hash} label="Login ID" value={e.loginId} />
                <InfoRow icon={Clock} label="Last scanned" value={e.lastScannedAt ? formatDateTime(e.lastScannedAt) : 'Never'} />
              </Card>
            </Section>

            <Section title="Recent reviews">
              {recent.loading && !recent.data ? <LoadingBlock rows={2} /> : recent.data?.history?.length ? (
                <div className="list">
                  {recent.data.history.map((h) => (
                    <div key={h._id} className="row stack-row">
                      <div className="row-line"><Stars value={h.rating} /><span className="muted small">{timeAgo(h.createdAt)}</span></div>
                      <p className="review-snippet">{h.suggestionText || h.suggestionId?.text || 'Review recorded'}</p>
                    </div>
                  ))}
                </div>
              ) : <p className="muted pad-s">{recent.error || 'No reviews linked to this employee yet.'}</p>}
            </Section>

            <Section title="Manage">
              <div className="list">
                <ActionRow icon={Power} tone={e.isActive ? 'amber' : 'green'} title={e.isActive ? 'Deactivate' : 'Activate'} sub={e.isActive ? 'Disables their sign-in and QR code' : 'Re-enables their sign-in and QR code'} onClick={() => setSheet('status')} />
                <ActionRow icon={KeyRound} title="Reset login" sub="Generate a new temporary password" onClick={() => setSheet('reset')} />
                <ActionRow icon={Trash2} danger title="Delete employee" sub="Only possible if they have no reviews" onClick={() => setSheet('delete')} />
              </div>
            </Section>
          </>
        )}
      </Async>

      <ConfirmSheet
        open={sheet === 'status'}
        onClose={() => setSheet(null)}
        title={e?.isActive ? 'Deactivate employee?' : 'Activate employee?'}
        message={e?.isActive ? `${e?.name} will not be able to sign in and their QR code will stop working.` : `${e?.name} will be able to sign in and their QR code will work again.`}
        confirmLabel={e?.isActive ? 'Deactivate' : 'Activate'}
        danger={e?.isActive}
        onConfirm={async () => {
          await setEmployeeStatus(id, !e.isActive);
          toast.success(e.isActive ? 'Employee deactivated' : 'Employee activated');
          reload();
        }}
      />
      <ConfirmSheet
        open={sheet === 'reset'}
        onClose={() => setSheet(null)}
        title="Reset login?"
        message="A new temporary password is generated and shown once. The old password stops working immediately."
        confirmLabel="Reset password"
        onConfirm={async () => setCreds(await resetEmployeeLogin(id))}
      />
      <ConfirmSheet
        open={sheet === 'delete'}
        onClose={() => setSheet(null)}
        title="Delete employee?"
        message={`${e?.name || 'This employee'} and their QR code will be removed. If they already have reviews, deactivate them instead.`}
        confirmLabel="Delete"
        danger
        onConfirm={async () => {
          await deleteEmployee(id);
          toast.success('Employee deleted');
          navigate('/company/employees', { replace: true });
        }}
      />
      <CredentialsSheet
        open={!!creds}
        onClose={() => setCreds(null)}
        title="Login reset"
        intro={`Share this with ${e?.name || 'the employee'}.`}
        loginId={creds?.loginId}
        password={creds?.generatedPassword}
      />
    </Screen>
  );
}
