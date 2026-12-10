import { useState } from 'react';
import { Copy, Check, ShieldAlert } from 'lucide-react';
import BottomSheet from './BottomSheet';
import { Button, Banner } from './ui';
import { copyText } from '../utils/clipboard';
import { useToast } from '../context/ToastContext';

function CopyLine({ label, value }) {
  const toast = useToast();
  const [done, setDone] = useState(false);
  const copy = async () => {
    if (await copyText(value)) {
      setDone(true);
      toast.success('Copied!');
      setTimeout(() => setDone(false), 1800);
    } else {
      toast.error('Couldn’t copy. Press and hold the text to copy it.');
    }
  };
  return (
    <div className={`cred-line ${done ? 'copied' : ''}`}>
      <div>
        <span className="cred-label">{label}</span>
        <span className="cred-value">{value}</span>
      </div>
      <button type="button" className={`icon-btn sm copy-btn ${done ? 'done' : ''}`} onClick={copy} aria-label={`Copy ${label}`}>
        {done ? <Check size={18} /> : <Copy size={18} />}
      </button>
    </div>
  );
}

/** One-time credentials display (new company / new employee / password reset). */
export default function CredentialsSheet({ open, onClose, title, intro, loginId, password, passwordNote, actions }) {
  const toast = useToast();
  const copyBoth = async () => {
    if (await copyText(both)) toast.success('Copied!');
    else toast.error('Couldn’t copy. Press and hold the text to copy it.');
  };
  const both = `Login ID: ${loginId}\nPassword: ${password}`;
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      dismissible={false}
      title={title}
      footer={
        <div className="stack">
          {actions}
          <Button variant="primary" block onClick={onClose}>Done</Button>
        </div>
      }
    >
      {intro && <p className="sheet-text">{intro}</p>}
      {loginId && <CopyLine label="Login ID" value={loginId} />}
      {password ? (
        <>
          <CopyLine label="Password" value={password} />
          <Banner tone="warn" icon={ShieldAlert}>
            This password is shown only once. The user must change it at first sign-in.
          </Banner>
          <Button variant="soft" block icon={Copy} onClick={copyBoth}>Copy both</Button>
        </>
      ) : (
        <p className="sheet-text muted">{passwordNote}</p>
      )}
    </BottomSheet>
  );
}
