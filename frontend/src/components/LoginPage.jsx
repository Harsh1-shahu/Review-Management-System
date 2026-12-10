import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { Star, ArrowLeft } from 'lucide-react';
import { Frame } from './AppShell';
import { Field, Button, Banner } from './ui';
import { useAuth } from '../context/AuthContext';
import { login as loginRequest } from '../api/authApi';
import { errMsg } from '../api/axios';
import { takeFlash } from '../utils/session';

/**
 * One reusable sign-in screen for admin / company / employee.
 * `idField` is the body key the backend expects: email (admin) or loginId.
 */
export default function LoginPage({ role, title, subtitle, idField, idLabel, idType = 'text', idPlaceholder, icon: Icon, home, pick }) {
  const { sessions, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [idValue, setIdValue] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);

  useEffect(() => {
    const f = takeFlash();
    if (f) setFlash(f);
  }, []);

  if (sessions[role]) return <Navigate to={home} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!idValue.trim()) next.id = `${idLabel} is required`;
    if (!password) next.password = 'Password is required';
    setErrors(next);
    setApiError('');
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const data = await loginRequest(role, { [idField]: idValue.trim(), password });
      const user = data[role];
      login(role, data.token, user);
      if (role !== 'admin' && user?.mustChangePassword) navigate(`/${role}/change-password`, { replace: true });
      else navigate(location.state?.from?.startsWith(`/${role}`) ? location.state.from : home, { replace: true });
    } catch (err) {
      setApiError(errMsg(err));
      setBusy(false);
    }
  };

  return (
    <Frame className="auth">
      <div className="auth-top">
        <Link to="/" className="icon-btn on-brand" aria-label="Back to start"><ArrowLeft size={22} /></Link>
        <div className="auth-badge"><Icon size={30} /></div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <Star className="auth-star s1" size={22} fill="currentColor" />
        <Star className="auth-star s2" size={14} fill="currentColor" />
      </div>
      <form className="auth-card" onSubmit={submit} noValidate>
        {flash && <Banner tone="warn">{flash}</Banner>}
        {apiError && <Banner tone="err">{apiError}</Banner>}
        <Field label={idLabel} type={idType} placeholder={idPlaceholder} autoComplete="username" autoCapitalize="none" autoCorrect="off" value={idValue} onChange={(e) => setIdValue(e.target.value.replace(/^\s+/, ''))} error={errors.id} />
        <Field label="Password" password autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} />
        <Button type="submit" size="lg" block loading={busy}>Sign in</Button>
        {pick && <p className="auth-foot">{pick}</p>}
      </form>
    </Frame>
  );
}
