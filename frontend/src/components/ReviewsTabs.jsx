import { useLocation, useNavigate } from 'react-router-dom';
import { Segmented } from './ui';

export default function ReviewsTabs() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (
    <Segmented
      options={[{ value: '/company/reviews', label: 'History' }, { value: '/company/analytics', label: 'Analytics' }]}
      value={pathname.startsWith('/company/analytics') ? '/company/analytics' : '/company/reviews'}
      onChange={(to) => navigate(to, { replace: true })}
    />
  );
}
