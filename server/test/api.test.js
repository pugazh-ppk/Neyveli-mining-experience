import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { repository } from '../src/repositories/index.js';

let server, base;
before(() => new Promise(done => { server = createApp({ repository, corsOrigins: ['http://localhost:5173'] }).listen(0, () => { base = `http://localhost:${server.address().port}/api`; done(); }); }));
after(() => server.close());
const get = async path => { const res = await fetch(base + path, { headers: { Origin: 'http://localhost:5173' } }); return { res, body: await res.json() }; };

for (const path of ['/mines', '/machinery', '/mining-process', '/statistics', '/gallery']) {
  test(`GET ${path} answers with data`, async () => {
    const { res, body } = await get(path);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    assert.ok(body.data);
  });
}
test('every cited source exists', async () => {
  for (const path of ['/mines', '/machinery', '/mining-process', '/statistics']) {
    const { body } = await get(path); const ids = new Set();
    JSON.stringify(body.data, (k, v) => { if (k === 'source') ids.add(v); if (k === 'sources') v.forEach(x => ids.add(x)); return v; });
    for (const id of ids) assert.match(body.sources[id]?.url ?? '', /^https:/, `${path} cites ${id}`);
  }
});
test('one machine by id, and 404 for an unknown one', async () => {
  assert.equal((await get('/machinery/mining-truck')).body.data.name, 'Mining truck');
  assert.equal((await get('/machinery/nope')).res.status, 404);
  assert.equal((await get('/nope')).res.status, 404);
});
test('gallery entries carry attribution', async () => {
  for (const p of (await get('/gallery')).body.data) for (const k of ['file', 'title', 'author', 'license', 'sourceUrl']) assert.ok(p[k], `${p.file} needs ${k}`);
});
