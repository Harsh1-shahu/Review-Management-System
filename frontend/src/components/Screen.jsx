import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

/** Header + scrollable body. `back` is a path string. */
export default function Screen({ title, subtitle, back, right, children, className = '', flush = false }) {
  const navigate = useNavigate();
  return (
    <>
      <header className="screen-head">
        {back && (
          <button type="button" className="icon-btn" aria-label="Go back" onClick={() => navigate(back)}>
            <ArrowLeft size={22} />
          </button>
        )}
        <div className="head-title">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {right && <div className="head-right">{right}</div>}
      </header>
      <main className={`screen ${flush ? 'flush' : ''} ${className}`}>{children}</main>
    </>
  );
}
