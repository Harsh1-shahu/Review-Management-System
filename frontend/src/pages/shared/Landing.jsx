import { Link } from 'react-router-dom';
import { ShieldCheck, Store, UserRound, Star, ChevronRight, QrCode } from 'lucide-react';
import { Frame } from '../../components/AppShell';
import { useAuth } from '../../context/AuthContext';
import './Landing.css';

const AREAS = [
  { role: 'company', icon: Store, title: 'Business', text: 'Employees, QR codes and reviews' },
  { role: 'employee', icon: UserRound, title: 'Employee', text: 'Your QR code and activity' },
  { role: 'admin', icon: ShieldCheck, title: 'Master admin', text: 'Create and manage companies' },
];

function LandingArtwork() {
  return (
    <div className="landing-art" aria-hidden="true">
      <div className="landing-art-halo" />
      <div className="landing-pedestal" />
      <div className="landing-scan-corners"><i /><i /><i /><i /></div>
      <div className="landing-qr-tile"><QrCode strokeWidth={1.65} /></div>
      <div className="landing-rating">
        {Array.from({ length: 5 }, (_, i) => (
          <Star key={i} fill="currentColor" strokeWidth={1.5} />
        ))}
      </div>
      <div className="landing-google">
        <svg viewBox="0 0 48 48" fill="none">
          <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.7-.4-4H24v7.6h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.8Z" />
          <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.8l-6.6-5c-1.8 1.2-4.2 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8V33A20 20 0 0 0 24 44Z" />
          <path fill="#FBBC05" d="M12.6 27.8a12 12 0 0 1 0-7.6V15H5.8a20 20 0 0 0 0 18l6.8-5.2Z" />
          <path fill="#EA4335" d="M24 11.8c3 0 5.7 1 7.8 3.1l5.8-5.8A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.8 15l6.8 5.2C14.2 15.4 18.7 11.8 24 11.8Z" />
        </svg>
      </div>
      <span className="landing-spark spark-one" />
      <span className="landing-spark spark-two" />
      <span className="landing-spark spark-three" />
    </div>
  );
}

export default function Landing() {
  const { sessions } = useAuth();
  return (
    <Frame className="auth landing-page">
      <div className="landing-brand" aria-hidden="true">
        <span><Star size={20} fill="currentColor" /></span>
        Review &amp; QR
      </div>
      <div className="auth-top tall">
        <div className="auth-badge"><Star size={30} fill="currentColor" /></div>
        <h1>Review &amp; QR</h1>
        <p>Turn happy customers into Google reviews with one scan.</p>
        <Star className="auth-star s1" size={22} fill="currentColor" />
        <Star className="auth-star s2" size={14} fill="currentColor" />
        <LandingArtwork />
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
