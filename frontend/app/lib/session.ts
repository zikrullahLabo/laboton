import { cookies } from 'next/headers';
export const SESSION_COOKIE = 'labo_session';
export type SessionUser = { id:string; name:string; email:string; role:'ADMIN'|'CUSTOMER'; username?:string };
export const portalUrl = () => (process.env.BACKEND_API_URL || 'http://127.0.0.1:4000/api/v1').replace(/\/$/,'')+'/portal';
export async function sessionRequest(path:string) {
  const token=(await cookies()).get(SESSION_COOKIE)?.value;
  if(!token)return null;
  const response=await fetch(portalUrl()+path,{headers:{Authorization:`Bearer ${token}`},cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(response.status===401||response.status===403)return null;
  if(!response.ok)throw new Error('The account service is unavailable. Please try again.');
  return response.json();
}
export async function currentUser():Promise<SessionUser|null> { return (await sessionRequest('/me'))?.data||null; }
