import Screen from '../../components/Screen';
import QrPanel from '../../components/QrPanel';
import { Async, Banner, Card } from '../../components/ui';
import useFetch from '../../hooks/useFetch';
import { getMyQr } from '../../api/employeeApi';
import { useRoleSession } from '../../context/AuthContext';

export default function EmployeeQr() {
  const { user } = useRoleSession('employee');
  const { data, loading, error, reload } = useFetch(getMyQr);
  const qr = data?.qrCode;
  const company = user?.companyName || 'the business';

  return (
    <Screen title="My QR code" subtitle="Show it to customers you served">
      <Async data={data} loading={loading} error={error} onRetry={reload} rows={3}>
        {qr && (
          <>
            {!qr.isActive && <Banner tone="warn">This QR code is inactive. Customers who scan it will see an error.</Banner>}
            <QrPanel
              image={qr.qrCodeImage}
              url={qr.reviewUrl}
              title="Scan to leave a review"
              caption={`Reviews are for ${company}. Your name only records who shared the code.`}
              filename={`my-qr-${(user?.name || 'employee').replace(/\s+/g, '-').toLowerCase()}.png`}
            />
            <Card className="slim">
              <p className="muted">Your QR code can only be replaced by your company admin.</p>
            </Card>
          </>
        )}
      </Async>
    </Screen>
  );
}
