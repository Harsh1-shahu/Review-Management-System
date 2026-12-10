import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Building2, PlusCircle, UserRound, Users, MessageSquareText, Star, Settings, QrCode, Activity,
} from 'lucide-react';

const starts = (...prefixes) => (p) => prefixes.some((x) => p === x || p.startsWith(`${x}/`));

export const NAV = {
  admin: [
    { to: '/admin', label: 'Home', icon: LayoutDashboard, match: (p) => p === '/admin' },
    { to: '/admin/companies', label: 'Companies', icon: Building2, match: starts('/admin/companies') },
    { to: '/admin/companies/new', label: 'Add', icon: PlusCircle, accent: true, match: (p) => p === '/admin/companies/new' },
    { to: '/admin/profile', label: 'Profile', icon: UserRound, match: starts('/admin/profile') },
  ],
  company: [
    { to: '/company', label: 'Home', icon: LayoutDashboard, match: (p) => p === '/company' },
    { to: '/company/employees', label: 'Team', icon: Users, match: starts('/company/employees') },
    { to: '/company/suggestions', label: 'Ideas', icon: MessageSquareText, match: starts('/company/suggestions') },
    { to: '/company/reviews', label: 'Reviews', icon: Star, match: starts('/company/reviews', '/company/analytics') },
    { to: '/company/profile', label: 'Settings', icon: Settings, match: starts('/company/profile') },
  ],
  employee: [
    { to: '/employee', label: 'Home', icon: LayoutDashboard, match: (p) => p === '/employee' },
    { to: '/employee/qr', label: 'My QR', icon: QrCode, match: starts('/employee/qr') },
    { to: '/employee/activity', label: 'Activity', icon: Activity, match: starts('/employee/activity') },
    { to: '/employee/profile', label: 'Profile', icon: UserRound, match: starts('/employee/profile') },
  ],
};

export default function BottomNav({ role }) {
  const { pathname } = useLocation();
  return (
    <nav className="bottom-nav" aria-label="Main">
      {NAV[role].map(({ to, label, icon: Icon, match, accent }) => {
        const active = match(pathname);
        return (
          <Link key={to} to={to} className={`nav-item ${active ? 'active' : ''} ${accent ? 'accent' : ''}`} aria-current={active ? 'page' : undefined}>
            <Icon size={accent ? 26 : 22} strokeWidth={active ? 2.4 : 2} />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
