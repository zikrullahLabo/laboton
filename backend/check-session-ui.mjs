import 'dotenv/config';
import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {db} from './dist/config/database.js';
const base='http://127.0.0.1:3000',suffix=randomBytes(5).toString('hex'),password=randomBytes(20).toString('hex');
const email=`ui-${suffix}@example.test`,staffEmail=`ui-admin-${suffix}@example.test`,username=`ui_${suffix}`;
let customerId,staffId;
async function call(action,body,cookie,method='POST',origin=base){return fetch(`${base}/api/session/${action}`,{method,headers:{'Content-Type':'application/json',Origin:origin,...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(30000)});}
try{
  assert.equal((await call('register',{name:'UI Test',email,phone:'+919000000000',password},undefined,'POST','https://untrusted.example')).status,403);
  assert.equal((await call('register',{name:'UI Test',email,phone:'+919000000000',password})).status,201);
  customerId=(await db.legacyCustomer.findFirstOrThrow({where:{email}})).id;
  const login=await call('login',{identifier:email,password,admin:false,remember:true});
  assert.equal(login.status,200);
  const data=await login.json();assert.equal(data.data.token,undefined);assert.equal(data.data.user.role,'CUSTOMER');
  const header=login.headers.get('set-cookie');assert.ok(/httponly/i.test(header));assert.ok(/samesite=lax/i.test(header));
  const cookie=header.split(';')[0];
  assert.equal((await call('me',undefined,cookie,'GET')).status,200);
  const blocked=await fetch(base+'/admin',{headers:{Cookie:cookie},redirect:'manual'});const html=await blocked.text();
  assert.ok((blocked.status===307&&blocked.headers.get('location')?.includes('/account'))||(html.includes('NEXT_REDIRECT')&&html.includes('/account')));
  assert.equal((await call('logout',undefined,cookie)).status,204);
  assert.equal((await call('me',undefined,cookie,'GET')).status,401);
  const salt=randomBytes(8).toString('hex'),hash=createHash('md5').update(password+process.env.LEGACY_SITE_SALT+salt).digest('hex');
  await db.$executeRaw`INSERT INTO tmp_users (name,whatsapp_no,role,email,username,password,vp,salt,two_step_enabled,device_check_enabled,otp,token,status) VALUES ('UI Admin Test','0000000000','1',${staffEmail},${username},${hash},'',${salt},0,0,'','',1)`;
  staffId=(await db.legacyStaff.findUniqueOrThrow({where:{username}})).id;
  const admin=await call('login',{identifier:username,password,admin:true,remember:false});assert.equal(admin.status,200);
  const adminCookie=admin.headers.get('set-cookie').split(';')[0];
  const directory=await fetch(base+'/admin/users',{headers:{Cookie:adminCookie},redirect:'manual'});const directoryHtml=await directory.text();
  assert.equal(directory.status,200);assert.ok(directoryHtml.includes(staffEmail));assert.ok(!directoryHtml.includes(hash));
  assert.equal((await call('logout',undefined,adminCookie)).status,204);
  console.log('Frontend verified: registration, CSRF rejection, HttpOnly session cookie, customer/admin separation, live staff directory, no token exposure, and logout revocation.');
}finally{
  if(customerId){await db.portalSession.deleteMany({where:{ownerId:customerId,ownerType:'customer'}});await db.legacyCustomer.delete({where:{id:customerId}});}
  if(staffId){await db.portalSession.deleteMany({where:{ownerId:staffId,ownerType:'staff'}});await db.legacyStaff.delete({where:{id:staffId}});}
  await db.$disconnect();
}
