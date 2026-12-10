import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Building2, Users } from 'lucide-react';
import Screen from '../../components/Screen';
import PagedList from '../../components/PagedList';
import { Avatar, Chips, Field, Fab, StatusPill } from '../../components/ui';
import usePaged from '../../hooks/usePaged';
import { listCompanies } from '../../api/adminApi';

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

export default function CompanyList() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');

  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  const paged = usePaged(
    async (page) => {
      const d = await listCompanies({ page, limit: 15, search: q || undefined, isActive: status === 'all' ? undefined : status });
      return { items: d.companies, pagination: d.pagination };
    },
    [q, status]
  );

  return (
    <>
      <Screen title="Companies" subtitle={paged.loading ? ' ' : `${paged.total} total`}>
        <Field icon={Search} type="search" placeholder="Search name, code, email or login ID" value={search} onChange={(e) => setSearch(e.target.value)} />
        <Chips options={FILTERS} value={status} onChange={setStatus} />
        <PagedList
          paged={paged}
          empty={{ icon: Building2, title: q || status !== 'all' ? 'No matching companies' : 'No companies yet', text: q || status !== 'all' ? 'Try a different search or filter.' : 'Create the first company to get started.' }}
        >
          {(c) => (
            <Link key={c._id} to={`/admin/companies/${c._id}`} className="card pad entity">
              <Avatar name={c.name} src={c.logoUrl} />
              <div className="entity-main">
                <b>{c.name}</b>
                <span>{c.email}</span>
                <span className="entity-meta"><Users size={13} /> {c.employeeCount ?? 0} {c.employeeCount === 1 ? 'employee' : 'employees'}</span>
              </div>
              <StatusPill active={c.isActive} />
            </Link>
          )}
        </PagedList>
      </Screen>
      <Fab to="/admin/companies/new" label="Create company" />
    </>
  );
}
