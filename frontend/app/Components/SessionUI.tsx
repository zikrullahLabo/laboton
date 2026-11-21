'use client';
import LoadingIndicator from './LoadingIndicator';
import Link from 'next/link';
import {useState,type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {useAuth} from './AuthProvider';
export function LoginForm({admin=false,register=false}:{admin?:boolean;register?:boolean}) {
  const {login}=useAuth(),router=useRouter();
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[created,setCreated]=useState(false);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const form=new FormData(event.currentTarget);setBusy(true);setError('');
    try {
      if(register){
        const response=await fetch('/api/session/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:form.get('name'),email:form.get('identifier'),phone:form.get('phone'),password:form.get('password')})});
        const data=await response.json();if(!response.ok)throw new Error(data.error||'Account creation failed');setCreated(true);
      } else {await login({identifier:String(form.get('identifier')),password:String(form.get('password')),admin,remember:form.get('remember')==='on',...(form.get('code')?{code:String(form.get('code'))}:{})});router.replace(admin?'/admin':'/account');router.refresh();}
    } catch(cause){setError(cause instanceof Error?cause.message:'Please try again.');}finally{setBusy(false);}
  }
  return <section className="container section"><div className="panel auth-form" style={{maxWidth:460,margin:'32px auto'}}><span className="eyebrow">{admin?'ADMINISTRATION':'YOUR LABOTON ACCOUNT'}</span><h1 style={{fontSize:30}}>{register?'Create an account':'Sign in to start your session'}</h1>{created?<div role="status"><p>Your account is ready.</p><Link href="/login" className="button">Sign in</Link></div>:<form onSubmit={submit}>{register&&<label>Full name<input name="name" required autoComplete="name" maxLength={100}/></label>}<label>{admin?'Username or email':'Email address'}<input name="identifier" type={admin?'text':'email'} required autoComplete="username" maxLength={255}/></label>{register&&<label>Phone number<input name="phone" type="tel" autoComplete="tel" required pattern="[+0-9 ()-]{7,25}"/></label>}<label>Password<input name="password" type="password" required minLength={register?12:1} maxLength={128} autoComplete={register?'new-password':'current-password'}/>{register&&<small>Use at least 12 characters.</small>}</label>{admin&&<label>Authenticator code <small>If enabled on your account</small><input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6}/></label>}{!register&&<label className="checkbox"><input name="remember" type="checkbox"/>Remember me</label>}{error&&<p role="alert" className="sf-form-error">{error}</p>}<button className="button" disabled={busy}>{busy?<LoadingIndicator inline label={register?'Creating account…':'Signing in…'}/>:register?'Create account':'Sign in'}</button></form>}<p>{admin?<Link href="/login">Customer sign in</Link>:<><Link href={register?'/login':'/register'}>{register?'Already registered? Sign in':'Create an account'}</Link> · <Link href="/admin-login">Admin sign in</Link></>}</p></div></section>;
}
export function AccountProfile(){
  const {user,loading,logout,updateName}=useAuth(),router=useRouter();
  const [message,setMessage]=useState(''),[busy,setBusy]=useState(false);
  if(loading)return <LoadingIndicator label="Loading your account…" />;
  if(!user)return <div className="container section"><h1>Your account</h1><Link className="button" href="/login">Sign in</Link></div>;
  async function signOut(){setBusy(true);try{await logout();router.replace('/login');router.refresh();}catch(error){setMessage(error instanceof Error?error.message:'Unable to sign out');}finally{setBusy(false);}}
  return <section className="container section"><div className="panel" style={{maxWidth:620,margin:'auto'}}><h1>Hello, {user.name}</h1><p>{user.email}</p>{user.role==='ADMIN'?<Link className="button" href="/admin">Open admin panel</Link>:<form onSubmit={async event=>{event.preventDefault();const name=String(new FormData(event.currentTarget).get('name'));setBusy(true);try{await updateName(name);setMessage('Profile updated');}catch(error){setMessage(error instanceof Error?error.message:'Unable to save');}finally{setBusy(false);}}}><label>Full name<input name="name" defaultValue={user.name} required maxLength={100}/></label><button className="button" disabled={busy}>Save profile</button></form>}{message&&<p role="status">{message}</p>}<button className="text-link" disabled={busy} onClick={signOut}>Sign out</button></div></section>;
}
