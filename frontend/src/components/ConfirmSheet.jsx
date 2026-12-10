import { useState } from 'react';
import BottomSheet from './BottomSheet';
import { Button, Banner } from './ui';
import { errMsg } from '../api/axios';

/**
 * onConfirm may be async. Errors from the API are shown inside the sheet;
 * the sheet closes on success.
 */
export default function ConfirmSheet({ open, onClose, title, message, confirmLabel = 'Confirm', danger = false, onConfirm }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (busy) return;
    setError('');
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={close}
      title={title}
      footer={
        <div className="btn-row">
          <Button variant="ghost" block onClick={close} disabled={busy}>Cancel</Button>
          <Button variant={danger ? 'danger' : 'primary'} block loading={busy} onClick={run}>{confirmLabel}</Button>
        </div>
      }
    >
      <p className="sheet-text">{message}</p>
      {error && <Banner tone="err">{error}</Banner>}
    </BottomSheet>
  );
}
