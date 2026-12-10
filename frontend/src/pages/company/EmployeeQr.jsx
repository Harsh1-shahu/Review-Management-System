import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import Screen from '../../components/Screen';
import QrPanel from '../../components/QrPanel';
import ConfirmSheet from '../../components/ConfirmSheet';
import { Async, Banner, Button, Card } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getEmployee, getEmployeeQr, regenerateEmployeeQr } from '../../api/companyApi';
import { useRoleSession } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function EmployeeQr() {
  const { id } = useParams();
  const { user } = useRoleSession('company');
  const toast = useToast();
  const { data, loading, error, reload } = useFetch(async () => {
    const [emp, qr] = await Promise.all([getEmployee(id), getEmployeeQr(id)]);
    return { employee: emp.employee, qrCode: qr.qrCode };
  }, [id]);
  const [confirm, setConfirm] = useState(false);

  const e = data?.employee;
  const qr = data?.qrCode;

  return (
    <Screen title="Send QR & link" subtitle={e?.name} back={`/company/employees/${id}`}>
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={3}>
        {qr && (
          <>
            {(!qr.isActive || !e.isActive) && (
              <Banner tone="warn">This QR code is inactive{!e.isActive ? ' because the employee is deactivated' : ''}. Customers who scan it will see an error.</Banner>
            )}
            <QrPanel
              image={qr.qrCodeImage}
              url={qr.reviewUrl}
              title="Scan to leave a review"
              caption={`Reviews are collected for ${user?.name || 'your company'}. This code only records that ${e.name} shared it.`}
              filename={`qr-${e.name.replace(/\s+/g, '-').toLowerCase()}.png`}
            />
            <Card className="slim">
              <p className="muted">
                Share this QR with customers served by <b>{e.name}</b>. Each scan and review is attributed to {e.name}, but the review is for the business.
              </p>
            </Card>
            <Button variant="soft" block icon={RefreshCw} onClick={() => setConfirm(true)}>Regenerate QR code</Button>
          </>
        )}
      </Async>

      <ConfirmSheet
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Regenerate QR code?"
        message="A new QR code and link are issued. Printed copies of the current QR code will stop working immediately."
        confirmLabel="Regenerate"
        danger
        onConfirm={async () => {
          await regenerateEmployeeQr(id);
          toast.success('New QR code issued');
          reload();
        }}
      />
    </Screen>
  );
}
