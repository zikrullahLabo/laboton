import 'dotenv/config';
import assert from 'node:assert/strict';
import {randomBytes,createHash,createHmac} from 'node:crypto';
import request from 'supertest';
import {app} from './dist/app.js';
import {db} from './dist/config/database.js';
const suffix=randomBytes(5).toString('hex'),password=randomBytes(20).toString('hex');
const email=`portal-test-${suffix}@example.test`,staffEmail=`staff-${suffix}@example.test`,username=`test_${suffix}`;
const salt=randomBytes(8).toString('hex');
const hash=createHash('md5').update(password+process.env.LEGACY_SITE_SALT+salt).digest('hex');
let customerId,staffId;
try {
  await request(app).post('/api/v1/portal/register').send({name:'Temporary Test',email,phone:'+919000000000',password}).expect(201);
  customerId=(await db.legacyCustomer.findFirstOrThrow({where:{email}})).id;
  const customer=await request(app).post('/api/v1/portal/login').send({identifier:email,password}).expect(200);
  const customerToken=customer.body.data.token;
  await request(app).get('/api/v1/portal/admin/users').set('Authorization',`Bearer ${customerToken}`).expect(403);
  await request(app).patch('/api/v1/portal/profile').set('Authorization',`Bearer ${customerToken}`).send({name:'Updated Test'}).expect(200);
  await request(app).post('/api/v1/portal/logout').set('Authorization',`Bearer ${customerToken}`).expect(204);
  await request(app).get('/api/v1/portal/me').set('Authorization',`Bearer ${customerToken}`).expect(401);
  await db.$executeRaw`INSERT INTO tmp_users (name,whatsapp_no,role,email,username,password,vp,salt,two_step_enabled,device_check_enabled,otp,token,status) VALUES ('Temporary Test','0000000000','1',${staffEmail},${username},${hash},'',${salt},0,0,'','',1)`;
  staffId=(await db.legacyStaff.findUniqueOrThrow({where:{username}})).id;
  const admin=await request(app).post('/api/v1/portal/login').send({identifier:username,password,admin:true}).expect(200);
  const adminToken=admin.body.data.token;
  const directory=await request(app).get('/api/v1/portal/admin/users').set('Authorization',`Bearer ${adminToken}`).expect(200);
  assert.ok(directory.body.data.every(row=>!('password' in row)&&!('salt' in row)&&!('totpSecret' in row)));
  await db.legacyStaff.update({where:{id:staffId},data:{twoStep:1,totpSecret:'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'}});
  await request(app).get('/api/v1/portal/me').set('Authorization',`Bearer ${adminToken}`).expect(401);
  await request(app).post('/api/v1/portal/login').send({identifier:username,password,admin:true}).expect(401);
  const buffer=Buffer.alloc(8);buffer.writeBigUInt64BE(BigInt(Math.floor(Date.now()/30000)));
  const digest=createHmac('sha1',Buffer.from('12345678901234567890')).update(buffer).digest();
  const code=((digest.readUInt32BE(digest[19]&15)&0x7fffffff)%1000000).toString().padStart(6,'0');
  const mfa=await request(app).post('/api/v1/portal/login').send({identifier:username,password,admin:true,code}).expect(200);
  await request(app).post('/api/v1/portal/logout').set('Authorization',`Bearer ${mfa.body.data.token}`).expect(204);
  await request(app).post('/api/v1/portal/login').send({identifier:username,password,admin:true,code}).expect(401);
  await db.legacyStaff.update({where:{id:staffId},data:{role:'4',twoStep:0}});
  await request(app).post('/api/v1/portal/login').send({identifier:username,password,admin:true}).expect(401);
  console.log('Verified registration, customer/staff login, role restrictions, profile update, logout revocation, MFA enforcement and replay rejection.');
} finally {
  if(customerId){await db.portalSession.deleteMany({where:{ownerId:customerId,ownerType:'customer'}});await db.legacyCustomer.delete({where:{id:customerId}});}
  if(staffId){await db.portalSession.deleteMany({where:{ownerId:staffId,ownerType:'staff'}});await db.legacyStaff.delete({where:{id:staffId}});}
  await db.$disconnect();
}
