import { useCallback, useEffect, useState } from 'react';
import { Bell, Star, BellOff, LogOut } from 'lucide-react';
import BottomSheet from './BottomSheet';
import { Avatar, Stars, Spinner, Button } from './ui';
import useFetch from '../hooks/useFetch';
import useNotifications from '../hooks/useNotifications';
import { useRoleSession } from '../context/AuthContext';
import { getProfile } from '../api/companyApi';
import { getMyProfile } from '../api/employeeApi';
import { timeAgo } from '../utils/format';

const QR_ENGINE_VERSION = 'v1.0.0';
const PLATFORM_NAME = 'Review & QR';
const ROLE_LABEL = { admin: 'Master Admin', company: 'Company Admin', employee: 'Employee' };

// Pages that change the company name/logo can ask the bar to re-read it.
export const refreshBrand = () => window.dispatchEvent(new Event('brand:refresh'));

/** One compact label/value row – always a single line. */
function KvRow({ label, value }) {
  return (
    <div className="kv-row">
      <span className="kv-label">{label}</span>
      <span className="kv-value">{value}</span>
    </div>
  );
}

/**
 * White top bar for every signed-in role:
 *   [logo] Name                      (bell) (profile)
 * Company + employee show the company logo/name; master admin shows the platform.
 */
export default function TopBar({ role }) {
  const { user, logout } = useRoleSession(role);
  const [profileOpen, setProfileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);

  const brand = useFetch(
    () => {
      if (role === 'company') return getProfile();
      if (role === 'employee') return getMyProfile();
      return Promise.resolve(null);
    },
    [role]
  );
  const { reload } = brand;
  useEffect(() => {
    window.addEventListener('brand:refresh', reload);
    return () => window.removeEventListener('brand:refresh', reload);
  }, [reload]);

  const notes = useNotifications(role);

  const company = brand.data?.company;
  const isAdmin = role === 'admin';
  const orgName = isAdmin ? PLATFORM_NAME : company?.name || user?.companyName || user?.name || '';
  const orgLogo = isAdmin ? '' : company?.logoUrl || user?.logoUrl || '';
  const personName = user?.name || '';
  // Profile photo: company admins use the company logo; others use the avatar fallback.
  const photo = role === 'company' ? orgLogo : user?.photoUrl || user?.avatarUrl || '';

  const openBell = () => {
    setBellOpen(true);
    notes.refresh();
  };
  const { markSeen } = notes;
  const closeBell = useCallback(() => {
    setBellOpen(false);
    markSeen();
  }, [markSeen]);

  return (
    <>
      <header className="topbar">
        <div className="topbar-brand">
          {isAdmin ? (
            <span className="avatar topbar-logo platform" aria-hidden="true"><Star size={18} fill="currentColor" /></span>
          ) : (
            <Avatar name={orgName} src={orgLogo} size={38} square={false} />
          )}
         <span className="topbar-name">{isAdmin ? (<><span>Master Admin</span><span className="topbar-subname">{PLATFORM_NAME}</span></>) : (orgName || '\u00A0')}
</span>
        </div>

        <button type="button" className="topbar-btn" aria-label={notes.unread ? `Notifications, ${notes.unread} unread` : 'Notifications'} onClick={openBell}>
          <Bell size={22} />
          {notes.unread > 0 && <span className="topbar-badge">{notes.unread > 9 ? '9+' : notes.unread}</span>}
        </button>
        <button type="button" className="topbar-profile" aria-label="Profile" onClick={() => setProfileOpen(true)}>
          <Avatar name={personName || orgName} src={photo} size={38} square={false} />
        </button>
      </header>

      <BottomSheet open={profileOpen} onClose={() => setProfileOpen(false)} title="Profile">
        <div className="profile-sheet">
          <Avatar name={personName || orgName} src={photo} size={72} square={false} />
          {personName && <p className="profile-sheet-name">{personName}</p>}
          <div className="kv-list">
            <KvRow label="Platform Role" value={ROLE_LABEL[role]} />
            <KvRow label="QR Engine Version" value={QR_ENGINE_VERSION} />
          </div>
          <Button variant="danger" block icon={LogOut} onClick={logout}>Sign out</Button>
        </div>
      </BottomSheet>

      <BottomSheet open={bellOpen} onClose={closeBell} title="Notifications">
        {notes.loading ? (
          <div className="notif-empty"><Spinner /></div>
        ) : notes.items.length === 0 ? (
          <div className="notif-empty">
            <BellOff size={26} />
            <p>{notes.supported ? 'No notifications yet. New reviews will show up here.' : 'You’re all caught up.'}</p>
          </div>
        ) : (
          <ul className="notif-list">
            {notes.items.map((n) => (
              <li key={n.id} className={`notif ${notes.unreadIds.has(n.id) ? 'unread' : ''}`}>
                <div className="row-line">
                  <Stars value={n.rating} size={14} />
                  <span className="muted small">{timeAgo(n.at)}</span>
                </div>
                <b>{n.title}</b>
                <p>{n.text}</p>
                {n.meta && <span className="muted small">{n.meta}</span>}
              </li>
            ))}
          </ul>
        )}
      </BottomSheet>
    </>
  );
}
