import Dashboard from './ui/Dashboard';
import { sessionRequest } from '../lib/session';

export default async function AdminOverview() {
  const response = await sessionRequest('/admin/customers').catch(() => null);
  const customers = Array.isArray(response?.data)
    ? response.data.map(({ name, email }: { name: string; email: string }) => ({ name, email }))
    : null;

  return <Dashboard customers={customers} />;
}
