import type { Metadata } from 'next';
import { AdminProvider } from './ui/AdminProvider';
import AdminShell from './ui/AdminShell';
import './admin.css';
import './console.css';
import './products/products.css';
import {redirect} from 'next/navigation';
import {currentUser} from '../lib/session';
export const metadata: Metadata = { title: { absolute: 'Laboton | Administration' } };
export default async function AdminLayout({children}:{children:React.ReactNode}) {
  const user=await currentUser();
  if(!user)redirect('/admin-login');
  if(user.role!=='ADMIN')redirect('/account');
  return <AdminProvider><AdminShell>{children}</AdminShell></AdminProvider>;
}
