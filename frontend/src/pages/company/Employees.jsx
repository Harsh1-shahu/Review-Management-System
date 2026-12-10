import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users, QrCode, ScanLine } from 'lucide-react';
import Screen from '../../components/Screen';
import PagedList from '../../components/PagedList';
import { Avatar, Chips, Field, Fab, StatusPill } from '../../components/ui';
import usePaged from '../../hooks/usePaged';
import { listEmployees } from '../../api/companyApi';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export default function Employees() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const paged = usePaged(
    async (page) => {
      const d = await listEmployees({ page, limit: 15, search: q || undefined, isActive: status === 'all' ? undefined : status });
      return { items: d.employees, pagination: d.pagination };
    },
    [q, status]
  );
  const filtered = q || status !== 'all';

  return (
    <>
      <Screen title="Team" subtitle={paged.loading ? ' ' : `${paged.total} ${paged.total === 1 ? 'employee' : 'employees'}`}>
        <Field icon={Search} type="search" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Chips options={FILTERS} value={status} onChange={setStatus} />
        <PagedList
          paged={paged}
          empty={{ icon: Users, title: filtered ? 'No matching employees' : 'No employees yet', text: filtered ? 'Try a different search or filter.' : 'Add an employee to give them a login and a QR code.' }}
        >
          {(e) => (
            <div key={e._id} className="card pad entity">
              <Link to={`/company/employees/${e._id}`} className="entity-link">
                <Avatar name={e.name} />
                <div className="entity-main">
                  <b>{e.name}</b>
                  <span>{e.designation || 'Employee'}</span>
                  <span className="entity-meta"><ScanLine size={13} /> {e.scanCount || 0} scans</span>
                </div>
              </Link>
              <div className="entity-side">
                <StatusPill active={e.isActive} />
                <Link to={`/company/employees/${e._id}/qr`} className="icon-btn sm soft" aria-label={`QR code for ${e.name}`}><QrCode size={18} /></Link>
              </div>
            </div>
          )}
        </PagedList>
      </Screen>
      <Fab to="/company/employees/new" label="Add employee" />
    </>
  );
}
