import { Outlet } from 'react-router-dom';
import BottomNav from './BottomNav';
import TopBar from './TopBar';

// Phone-sized frame. On desktop it is centred and capped at a phone width.
// The top bar appears on the main tab screens (the ones with the bottom nav);
// form / detail screens keep their own back-arrow header.
export default function AppShell({ role, nav = true }) {
  return (
    <div className="shell">
      {nav && <TopBar role={role} />}
      <div className="shell-body">
        <Outlet />
      </div>
      {nav && <BottomNav role={role} />}
    </div>
  );
}

export function Frame({ children, className = '' }) {
  return <div className={`shell ${className}`}>{children}</div>;
}
