import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { portalUrl, SESSION_COOKIE } from '../../../lib/session';

async function handle(request:NextRequest,{params}:{params:Promise<{action:string}>}) {
  const {action}=await params;
  const allowed:Record<string,string>={login:'POST',register:'POST',logout:'POST',me:'GET',profile:'PATCH'};
  if(allowed[action]!==request.method)return NextResponse.json({error:'Route not found'},{status:404});
  const expectedOrigin=request.nextUrl.protocol+'//'+request.headers.get('host');
  if(request.method!=='GET'&&request.headers.get('origin')!==expectedOrigin)return NextResponse.json({error:'Request origin is not allowed'},{status:403});
  try {
    const store=await cookies(),token=store.get(SESSION_COOKIE)?.value;
    const body=request.method==='GET'||action==='logout'?undefined:await request.json();
    const response=await fetch(`${portalUrl()}/${action}`,{method:request.method,headers:{'Content-Type':'application/json',...(token?{Authorization:`Bearer ${token}`}:{})},body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(15000)});
    if(action==='logout'&&(response.ok||response.status===401)) {
      store.delete(SESSION_COOKIE); return new NextResponse(null,{status:204});
    }
    const data=response.status===204?{}:await response.json();
    if(action==='login'&&response.ok) {
      store.set(SESSION_COOKIE,data.data.token,{httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/',...(body.remember?{expires:new Date(data.data.expiresAt)}:{})});
      return NextResponse.json({data:{user:data.data.user}},{headers:{'Cache-Control':'no-store'}});
    }
    return NextResponse.json(data,{status:response.status,headers:{'Cache-Control':'no-store'}});
  } catch { return NextResponse.json({error:'The account service is unavailable. Please try again.'},{status:503}); }
}
export const GET=handle;
export const POST=handle;
export const PATCH=handle;
