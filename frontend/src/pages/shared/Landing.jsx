import { Link } from 'react-router-dom';
import { ShieldCheck, Store, UserRound, Star, ChevronRight } from 'lucide-react';
import { Frame } from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';

const AREAS = [
  { role: 'company', icon: Store, title: 'Business', text: 'Employees, QR codes and reviews' },
  { role: 'employee', icon: UserRound, title: 'Employee', text: 'Your QR code and activity' },
  { role: 'admin', icon: ShieldCheck, title: 'Master admin', text: 'Create and manage companies' },
];

export default function Landing() {
  const { sessions } = useAuth();
  return (
    <Frame className="auth">
      <div className="auth-top tall">
        <div className="auth-badge"><Star size={30} fill="currentColor" /></div>
        <h1>Review & QR</h1>
        <p>Turn happy customers into Google reviews with one scan.</p>
        <Star className="auth-star s1" size={22} fill="currentColor" />
        <Star className="auth-star s2" size={14} fill="currentColor" />
      </div>
      <div className="auth-card">
        <h2 className="auth-heading">Sign in as</h2>
        {AREAS.map(({ role, icon: Icon, title, text }) => (
          <Link key={role} to={`/${role}${sessions[role] ? '' : '/login'}`} className="row link card pad">
            <span className="row-icon brand"><Icon size={20} /></span>
            <span className="row-main">
              <span className="row-title">{title}</span>
              <span className="row-sub">{sessions[role] ? 'Continue where you left off' : text}</span>
            </span>
            <ChevronRight size={18} className="row-chev" />
          </Link>
        ))}
        <p className="auth-foot">Customers: scan the QR code you were given to leave a review.</p>
      </div>
    </Frame>
  );
}
