import { forwardRef, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Loader2, AlertTriangle, WifiOff, Eye, EyeOff, Star, ChevronRight, Plus,
} from 'lucide-react';
import { initials } from '../utils/format';

/* ---------- Buttons ---------- */
export function Button({
  variant = 'primary', size = 'md', block = false, loading = false, icon: Icon, children, className = '', disabled, type = 'button', ...rest
}) {
  return (
    <button
      type={type}
      className={`btn ${variant} ${size} ${block ? 'block' : ''} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? <Loader2 size={18} className="spin" /> : Icon ? <Icon size={18} /> : null}
      {children && <span>{children}</span>}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className = '', ...rest }) {
  return (
    <button type="button" className={`icon-btn ${className}`} aria-label={label} {...rest}>
      <Icon size={20} />
    </button>
  );
}

export function Fab({ to, onClick, label = 'Add' }) {
  const inner = <Plus size={26} strokeWidth={2.6} />;
  return to ? (
    <Link to={to} className="fab" aria-label={label}>{inner}</Link>
  ) : (
    <button type="button" className="fab" aria-label={label} onClick={onClick}>{inner}</button>
  );
}

/* ---------- Form field ---------- */
export const Field = forwardRef(function Field(
  { label, error, hint, icon: Icon, textarea, select, password, children, id, className = '', ...props }, ref
) {
  const auto = useId();
  const fid = id || auto;
  const [show, setShow] = useState(false);
  const Tag = textarea ? 'textarea' : select ? 'select' : 'input';
  const type = password ? (show ? 'text' : 'password') : props.type;
  return (
    <div className={`field ${error ? 'has-error' : ''} ${className}`}>
      {label && (
        <label htmlFor={fid} className="field-label">
          {label}
          {props.required && <span className="req"> *</span>}
        </label>
      )}
      <div className="input-wrap">
        {Icon && <Icon size={18} className="input-icon" />}
        <Tag
          ref={ref}
          id={fid}
          className={`input ${Icon ? 'with-icon' : ''} ${password ? 'with-right' : ''}`}
          aria-invalid={!!error}
          {...props}
          type={Tag === 'input' ? type : undefined}
        >
          {select ? children : undefined}
        </Tag>
        {password && (
          <button type="button" className="input-toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  );
});

/* ---------- Surfaces ---------- */
export const Card = ({ children, className = '', pad = true, ...rest }) => (
  <section className={`card ${pad ? 'pad' : ''} ${className}`} {...rest}>{children}</section>
);

export function Tile({ label, value, icon: Icon, tone = 'brand', sub }) {
  return (
    <div className="tile">
      <div className="tile-top">
        <span className="tile-label">{label}</span>
        {Icon && <span className={`tile-icon ${tone}`}><Icon size={16} /></span>}
      </div>
      <div className="tile-value">{value}</div>
      {sub && <div className="tile-sub">{sub}</div>}
    </div>
  );
}

export const Pill = ({ tone = 'neutral', children }) => <span className={`pill ${tone}`}>{children}</span>;
export const StatusPill = ({ active }) => <Pill tone={active ? 'ok' : 'off'}>{active ? 'Active' : 'Inactive'}</Pill>;

export function Avatar({ name, src, size = 44, square = true }) {
  const [broken, setBroken] = useState(false);
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return src && !broken ? (
    <img className={`avatar ${square ? 'sq' : ''}`} style={style} src={src} alt="" onError={() => setBroken(true)} />
  ) : (
    <span className={`avatar ${square ? 'sq' : ''}`} style={style} aria-hidden="true">{initials(name)}</span>
  );
}

export const Section = ({ title, action, children }) => (
  <div className="section">
    <div className="section-head">
      <h2>{title}</h2>
      {action}
    </div>
    {children}
  </div>
);

/** Tappable list row: icon tile + title/sub + chevron */
export function ActionRow({ icon: Icon, tone = 'brand', title, sub, to, onClick, end, danger, disabled }) {
  const body = (
    <>
      {Icon && <span className={`row-icon ${danger ? 'danger' : tone}`}><Icon size={20} /></span>}
      <span className="row-main">
        <span className="row-title">{title}</span>
        {sub && <span className="row-sub">{sub}</span>}
      </span>
      {end ?? <ChevronRight size={18} className="row-chev" />}
    </>
  );
  return to ? (
    <Link to={to} className="row link">{body}</Link>
  ) : (
    <button type="button" className={`row link ${danger ? 'is-danger' : ''}`} onClick={onClick} disabled={disabled}>{body}</button>
  );
}

export const InfoRow = ({ icon: Icon, label, value, children }) => (
  <div className="info-row">
    {Icon && <Icon size={18} className="info-icon" />}
    <div className="info-main">
      <span className="info-label">{label}</span>
      <span className="info-value">{children || value || '—'}</span>
    </div>
  </div>
);

/* ---------- Controls ---------- */
export function Segmented({ options, value, onChange }) {
  return (
    <div className="seg" role="tablist">
      {options.map((o) => (
        <button key={o.value} type="button" role="tab" aria-selected={value === o.value} className={value === o.value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chips({ options, value, onChange }) {
  return (
    <div className="chip-row" role="tablist">
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="tab" aria-selected={value === o.value} className={`chip ${value === o.value ? 'on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Banner = ({ tone = 'warn', icon: Icon = AlertTriangle, children, action }) => (
  <div className={`banner ${tone}`}>
    <Icon size={18} />
    <div className="banner-text">{children}</div>
    {action}
  </div>
);

/* ---------- Stars ---------- */
export function Stars({ value = 0, size = 14 }) {
  return (
    <span className="stars" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= Math.round(value) ? 'on' : ''} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />
      ))}
    </span>
  );
}

/* ---------- States ---------- */
export const Spinner = ({ size = 22 }) => <Loader2 size={size} className="spin" />;

export function LoadingBlock({ rows = 3 }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton" />)}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="state">
      {Icon && <span className="state-icon"><Icon size={26} /></span>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  const offline = /reach the server|connection/i.test(message || '');
  return (
    <div className="state">
      <span className="state-icon err">{offline ? <WifiOff size={26} /> : <AlertTriangle size={26} />}</span>
      <h3>{offline ? 'You appear to be offline' : 'Something went wrong'}</h3>
      <p>{message}</p>
      {onRetry && <Button variant="soft" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

/** Standard async rendering: skeleton -> error -> children */
export function Async({ loading, error, data, onRetry, rows = 3, children }) {
  if (!data && loading) return <LoadingBlock rows={rows} />;
  if (!data && error) return <ErrorState message={error} onRetry={onRetry} />;
  if (!data) return null;
  return children;
}

export function Bars({ items, max, tone = 'amber' }) {
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="bars">
      {items.map((i) => (
        <div className="bar-row" key={i.label}>
          <span className="bar-label">{i.label}</span>
          <span className="bar-track"><span className={`bar-fill ${tone}`} style={{ width: `${(i.value / top) * 100}%` }} /></span>
          <span className="bar-value">{i.value}</span>
        </div>
      ))}
    </div>
  );
}
