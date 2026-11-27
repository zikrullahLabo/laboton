import {redirect} from 'next/navigation';
import {sessionRequest} from '../../lib/session';
type Entry={id:string;name:string;email:string;username?:string;role?:string;status:number};
export default async function AccountDirectory({staff=false,search=''}:{staff?:boolean;search?:string}){
  const response=await sessionRequest(staff?'/admin/users':'/admin/customers');
  if(!response)redirect('/admin-login');
  const term = search.trim().toLowerCase();
  const rows:Entry[]=response.data.filter((row:Entry) => !term || row.email.toLowerCase().includes(term) || row.name?.toLowerCase().includes(term));
  return <section className="ad-panel"><div className="ad-panel-heading"><div><h1>{staff?'Staff users':'Customers'}</h1><p>{staff?'Existing staff accounts and assigned roles.':'Registered customer accounts.'}</p></div><span>{rows.length} accounts</span></div><div className="ad-table-scroll"><table className="ad-table"><thead><tr><th>Name</th><th>Email</th>{staff&&<><th>Username</th><th>Role</th></>}<th>Status</th></tr></thead><tbody>{rows.map(row=><tr key={row.id}><td>{row.name||'—'}</td><td>{row.email}</td>{staff&&<><td>{row.username}</td><td>{row.role}</td></>}<td>{row.status===1?'Active':'Inactive'}</td></tr>)}</tbody></table>{!rows.length&&<p>No accounts found.</p>}</div></section>;
}
