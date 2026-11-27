import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL = 'mysql://test:test@127.0.0.1:3306/labo_api_test';
const { app } = await import('../src/app.js');
const { db } = await import('../src/config/database.js');
after(() => db.$disconnect());

test('page writes preserve the creator, record the authenticated editor, reject stale versions, and keep authors private', async () => {
  type StoredPage = { kind: string; id: string; data: Record<string, unknown>; updatedAt: Date };
  let stored: StoredPage | null = null;
  let actor = 'First Admin';
  let time = 0;
  const session = { id: 'mock', ownerId: 1n, ownerType: 'staff', expiresAt: new Date(8.64e15) };
  const siteContent = {
    findUnique: async () => stored,
    findMany: async () => stored ? [stored] : [],
    upsert: async ({ create }: { create: Omit<StoredPage, 'updatedAt'> }) =>
      stored = { ...create, updatedAt: new Date(++time * 1000) },
  };
  Object.defineProperty(db, 'portalSession', { value: { findUnique: async () => session }, configurable: true });
  Object.defineProperty(db, 'legacyStaff', { value: { findUnique: async () => ({ id: 1n, name: actor, status: 1, role: '1' }) }, configurable: true });
  Object.defineProperty(db, 'legacyRole', { value: { findUnique: async () => ({ status: 1, role: 'admin' }) }, configurable: true });
  Object.defineProperty(db, 'siteContent', { value: siteContent, configurable: true });
  Object.defineProperty(db, '$transaction', { value: async (run: (tx: { siteContent: typeof siteContent }) => unknown) => run({ siteContent }), configurable: true });
  const section = { title: 'Equipment', text: '', image: '', imageAlt: '', linkLabel: '', href: '', gallery: [] };
  const page = { title: 'Home', path: '/', published: true, replace: false, sections: [section], seoTitle: '', seoDescription: '' };
  const put = (data: Record<string, unknown>) => request(app).put('/api/v1/site/admin/page/home').set('Authorization', 'Bearer ' + 'a'.repeat(64)).send(data);

  const first = await put({ ...page, audit: { createdBy: 'Untrusted' } }).expect(200);
  assert.deepEqual(first.body.data.audit, { createdBy: actor, updatedBy: actor });
  const original = first.body.data.sections[0];
  assert.ok(original.id);
  assert.equal(original.audit.createdBy, actor);
  actor = 'Second Admin';
  const updated = await put({ ...page, sections: [{ ...original, seoTitle: 'Equipment metadata' }, { ...section, title: 'Cooling' }], seoTitle: 'New title', _expectedUpdatedAt: first.body.updatedAt }).expect(200);
  assert.deepEqual(updated.body.data.audit, { createdBy: 'First Admin', updatedBy: actor });
  const [edited, added] = updated.body.data.sections;
  assert.equal(edited.id, original.id);
  assert.equal(edited.seoTitle, 'Equipment metadata');
  assert.equal(edited.audit.createdBy, 'First Admin');
  assert.equal(edited.audit.updatedBy, actor);
  assert.equal(added.audit.createdBy, actor);
  actor = 'Third Admin';
  const reordered = await put({ ...page, sections: [added, edited], seoTitle: 'New title', _expectedUpdatedAt: updated.body.updatedAt }).expect(200);
  assert.deepEqual(reordered.body.data.sections[1].audit, edited.audit);
  await put({ ...page, _expectedUpdatedAt: first.body.updatedAt }).expect(409);
  const publicSite = await request(app).get('/api/v1/site').expect(200);
  assert.deepEqual(publicSite.body[0].data, { ...page, sections: [{ ...section, title: 'Cooling' }, section], seoTitle: 'New title' });

  stored = null;
  const category = { name: 'Cooling equipment', parentId: '0', description: '', imageUrl: '', published: true,
    sectionId: original.id, seoTitle: '', seoDescription: '' };
  const putCategory = (data: Record<string, unknown>) => request(app).put('/api/v1/site/admin/category/10')
    .set('Authorization', 'Bearer ' + 'a'.repeat(64)).send(data);
  const legacyCategory = await putCategory({ ...category, _expectedUpdatedAt: null }).expect(200);
  assert.equal(legacyCategory.body.data.sectionId, original.id);
  assert.deepEqual(legacyCategory.body.data.audit, { createdBy: '', updatedBy: actor });
  await putCategory({ ...category, published: false, _expectedUpdatedAt: null }).expect(409);
  const deactivated = await putCategory({ ...category, published: false, _expectedUpdatedAt: legacyCategory.body.updatedAt }).expect(200);
  assert.equal(deactivated.body.data.published, false);
});
