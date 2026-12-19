import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { validateConfig, probe, checkAll, updateHistory, summary, endpoint, loadState, atomicWrite } from '../src/monitor.js';
import { renderReport } from '../src/report.js';
import { runRound } from '../src/cli.js';

async function service(t) {
  const server = http.createServer((req, res) => {
    if (req.url === '/timeout') return;
    if (req.url === '/redirect') res.writeHead(302, { Location: '/ok' }).end();
    else res.writeHead(req.url === '/fail' ? 503 : 200).end('body is not stored');
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => { server.closeAllConnections(); return new Promise(resolve => server.close(resolve)); });
  return `http://127.0.0.1:${server.address().port}`;
}
async function temporary(t) { const dir = await mkdtemp(path.join(tmpdir(), 'beaconwatch-')); t.after(() => rm(dir, { recursive: true, force: true })); return dir; }
const config = url => validateConfig({ monitors: [{ id: 'app', name: 'App', url, timeoutMs: 1000 }] });

test('validates schemes, credentials, IDs, intervals and status ranges', () => {
  for (const data of [{ monitors: [] }, { monitors: [{ id: 'a', name: 'A', url: 'file:///etc/passwd' }] }, { monitors: [{ id: 'a', name: 'A', url: 'https://user:pass@example.com' }] }, { ...config('http://localhost'), intervalSeconds: 0 }, { monitors: [{ ...config('http://localhost').monitors[0], expectedStatus: [500, 200] }] }]) assert.throws(() => validateConfig(data), /config/);
  assert.equal(endpoint('https://example.com/health?token=private#secret'), 'https://example.com/health');
});
test('actual HTTP checks distinguish healthy, bad status, redirect and timeout', async t => {
  const base = await service(t);
  const c = validateConfig({ monitors: ['/ok', '/fail', '/redirect', '/timeout'].map((p, i) => ({ id: 'm' + i, name: p, url: base + p, timeoutMs: p === '/timeout' ? 100 : 2000 })) });
  const results = await checkAll(c.monitors);
  assert.deepEqual(results.map(r => r.up), [true, false, false, false]);
  assert.equal(results[1].status, 503); assert.equal(results[2].status, 302); assert.equal(results[3].error, 'timeout');
  const accepted = { ...c.monitors[2], expectedStatus: [300, 399] };
  assert.equal((await probe(accepted)).up, true);
});
test('bounded histories reset when endpoint changes and summarize samples', () => {
  const c = config('http://localhost/health?token=private');
  let state = null;
  for (let i = 0; i < 5; i++) state = updateHistory(state, c, [{ id: 'app', at: 100 + i, latencyMs: 10, up: i % 2 === 0, status: i % 2 === 0 ? 200 : 503, error: i % 2 === 0 ? null : 'unexpected-status' }], 3);
  assert.equal(state.monitors[0].samples.length, 3);
  assert.ok(Math.abs(summary(state.monitors[0]).availability - 200 / 3) < .001);
  assert.doesNotMatch(JSON.stringify(state), /private/);
  const changed = updateHistory(state, config('http://localhost/new'), [{ id: 'app', at: 200, latencyMs: 1, up: true, status: 200, error: null }]);
  assert.equal(changed.monitors[0].samples.length, 1);
});
test('reports escape untrusted text, have both languages and do not execute script', () => {
  const c = config('http://localhost'); c.monitors[0].name = '<img src=x onerror=alert(1)>';
  const state = updateHistory(null, c, [{ id: 'app', at: 1, latencyMs: 2, up: true, status: 200, error: null }]);
  for (const lang of ['en', 'zh-TW']) { const html = renderReport(state, lang); assert.doesNotMatch(html, /<img|<script/); assert.match(html, /&lt;img/); assert.match(html, /default-src 'none'/); }
  assert.match(renderReport(state, 'en'), /Successful samples/);
  assert.match(renderReport(state, 'zh-TW'), /成功樣本比例/);
});
test('atomic persistence round-trips and refuses corrupt histories', async t => {
  const dir = await temporary(t), file = path.join(dir, 'history.json');
  assert.equal(await loadState(file), null);
  const state = updateHistory(null, config('http://localhost'), [{ id: 'app', at: 1, latencyMs: 2, up: true, status: 200, error: null }]);
  await atomicWrite(file, JSON.stringify(state)); assert.deepEqual(await loadState(file), state);
  await atomicWrite(file, JSON.stringify({ ...state, updatedAt: 2 })); assert.equal((await loadState(file)).updatedAt, 2);
  await writeFile(file, '{broken'); await assert.rejects(loadState(file), /state/); assert.equal(await readFile(file, 'utf8'), '{broken');
});
test('complete round creates history and two report files', async t => {
  const dir = await temporary(t), base = await service(t);
  await runRound(config(base), dir); await runRound(config(base), dir);
  const state = await loadState(path.join(dir, 'history.json'));
  assert.equal(state.monitors[0].samples.length, 2);
  assert.match(await readFile(path.join(dir, 'status.en.html'), 'utf8'), /Beaconwatch/);
  assert.match(await readFile(path.join(dir, 'status.zh-TW.html'), 'utf8'), /服務狀態/);
});
test('CLI help is bilingual and invalid arguments fail', () => {
  const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
  for (const lang of ['en', 'zh-TW']) { const r = spawnSync(process.execPath, [cli, '--help', '--lang', lang], { encoding: 'utf8' }); assert.equal(r.status, 0); assert.match(r.stdout, lang === 'en' ? /Usage/ : /用法/); }
  assert.equal(spawnSync(process.execPath, [cli, '--unknown'], { encoding: 'utf8' }).status, 1);
});

test('one-shot CLI exit codes and exclusive output lock', async t => {
  const root = await temporary(t), base = await service(t);
  const cli = fileURLToPath(new URL('../src/cli.js', import.meta.url));
  const configFile = path.join(root, 'config.json');
  async function run() {
    return new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [cli, '--config', configFile, '--once', '--out', root]);
      let stderr = ''; child.stdout.resume(); child.stderr.on('data', bytes => stderr += bytes); child.on('error', reject); child.on('close', code => resolve({ code, stderr }));
    });
  }
  await writeFile(configFile, JSON.stringify(config(base + '/ok')));
  assert.equal((await run()).code, 0);
  await writeFile(configFile, JSON.stringify(config(base + '/fail')));
  assert.equal((await run()).code, 2);
  await writeFile(path.join(root, '.beaconwatch.lock'), 'test lock');
  const locked = await run(); assert.equal(locked.code, 1); assert.match(locked.stderr, /lock/);
});
