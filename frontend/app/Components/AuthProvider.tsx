'use client';
import { createContext,useContext,useEffect,useState,type ReactNode } from 'react';
import type { SessionUser } from '../lib/session';
type State={user:SessionUser|null;loading:boolean;login:(input:{identifier:string;password:string;admin:boolean;remember:boolean;code?:string})=>Promise<void>;logout:()=>Promise<void>;updateName:(name:string)=>Promise<void>};
const Context=createContext<State|null>(null);
async function call(action:string,body?:unknown,method='POST') {
  const response=await fetch(`/api/session/${action}`,{method,headers:{'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),cache:'no-store'});
  const data=response.status===204?{}:await response.json();
  if(!response.ok)throw new Error(data.error||'Unable to complete the request.');
  return data;
}
export function AuthProvider({children}:{children:ReactNode}) {
  const [user,setUser]=useState<SessionUser|null>(null),[loading,setLoading]=useState(true);
  useEffect(()=>{let active=true;void call('me',undefined,'GET').then(data=>{if(active)setUser(data.data);}).catch(()=>{if(active)setUser(null);}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};},[]);
  async function login(input:Parameters<State['login']>[0]) {const data=await call('login',input);setUser(data.data.user);}
  async function logout(){await call('logout');setUser(null);}
  async function updateName(name:string){const data=await call('profile',{name},'PATCH');setUser(data.data);}
  return <Context.Provider value={{user,loading,login,logout,updateName}}>{children}</Context.Provider>;
}
export function useAuth(){const state=useContext(Context);if(!state)throw new Error('Authentication provider is missing');return state;}
