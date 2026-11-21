'use client';
import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {useAuth} from '../../Components/AuthProvider';
export default function AdminLogout(){const {logout}=useAuth(),router=useRouter();const [busy,setBusy]=useState(false),[error,setError]=useState('');return <><button className="ad-btn secondary" disabled={busy} onClick={async()=>{setBusy(true);try{await logout();router.replace('/admin-login');router.refresh();}catch(cause){setError(cause instanceof Error?cause.message:'Unable to sign out');}finally{setBusy(false);}}}>{busy?'Signing out…':'Sign out'}</button>{error&&<span role="alert">{error}</span>}</>;}
