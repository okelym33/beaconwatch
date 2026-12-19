import http from 'node:http';
import https from 'node:https';
import { createHash } from 'node:crypto';
import { readFile, writeFile, rename, unlink, lstat } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

export function validateConfig(data) {
  if (!data || !Array.isArray(data.monitors) || data.monitors.length < 1 || data.monitors.length > 50) throw new Error('config');
  const ids = new Set();
  const monitors = data.monitors.map(m => {
    if (!m || typeof m.id !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(m.id) || ids.has(m.id) || typeof m.name !== 'string' || !m.name.trim() || m.name.length > 120 || typeof m.url !== 'string' || m.url.length > 4000) throw new Error('config');
    ids.add(m.id);
    let url; try { url = new URL(m.url); } catch { throw new Error('config'); }
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new Error('config');
    const timeoutMs = m.timeoutMs ?? 5000;
    const expectedStatus = m.expectedStatus ?? [200, 299];
    if (!Number.isInteger(timeoutMs) || timeoutMs < 50 || timeoutMs > 30000 || !Array.isArray(expectedStatus) || expectedStatus.length !== 2 || expectedStatus.some(s => !Number.isInteger(s) || s < 100 || s > 599) || expectedStatus[0] > expectedStatus[1]) throw new Error('config');
    return { id: m.id, name: m.name.trim(), url: url.href, timeoutMs, expectedStatus };
  });
  const intervalSeconds = data.intervalSeconds ?? 60;
  if (!Number.isInteger(intervalSeconds) || intervalSeconds < 5 || intervalSeconds > 86400) throw new Error('config');
  return { monitors, intervalSeconds };
}

export function probe(monitor) {
  return new Promise(resolve => {
    const start = performance.now();
    let done = false, timer;
    const finish = data => { if (done) return; done = true; clearTimeout(timer); resolve({ at: Date.now(), latencyMs: Math.round(performance.now() - start), ...data }); };
    const transport = monitor.url.startsWith('https:') ? https : http;
    const request = transport.request(monitor.url, { method: 'GET', agent: false, headers: { 'User-Agent': 'Beaconwatch/0.1.0', Connection: 'close' } }, response => {
      const status = response.statusCode;
      response.destroy();
      const up = status >= monitor.expectedStatus[0] && status <= monitor.expectedStatus[1];
      finish({ up, status, error: up ? null : 'unexpected-status' });
    });
    timer = setTimeout(() => { finish({ up: false, status: null, error: 'timeout' }); request.destroy(); }, monitor.timeoutMs);
    request.on('error', () => finish({ up: false, status: null, error: 'connection' }));
    request.end();
  });
}

export async function checkAll(monitors, concurrency = 4) {
  const results = new Array(monitors.length); let index = 0;
  async function worker() { while (index < monitors.length) { const i = index++; results[i] = { id: monitors[i].id, ...await probe(monitors[i]) }; } }
  await Promise.all(Array.from({ length: Math.min(concurrency, monitors.length) }, worker));
  return results;
}
export const endpoint = url => { const parsed = new URL(url); return parsed.origin + parsed.pathname; };
export function updateHistory(previous, config, results, limit = 720) {
  const monitors = config.monitors.map(m => {
    const fingerprint = createHash('sha256').update(m.url + JSON.stringify(m.expectedStatus)).digest('hex');
    const before = previous?.monitors?.find(old => old.id === m.id && old.fingerprint === fingerprint);
    const result = results.find(r => r.id === m.id);
    if (!result) throw new Error('missingResult');
    return { id: m.id, name: m.name, endpoint: endpoint(m.url), fingerprint, samples: [...(before?.samples ?? []), result].slice(-limit) };
  });
  return { version: 1, updatedAt: Date.now(), monitors };
}
export function summary(monitor) {
  const samples = monitor.samples;
  return { current: samples.at(-1), total: samples.length, availability: samples.length ? samples.filter(s => s.up).length / samples.length * 100 : null, averageLatencyMs: samples.length ? Math.round(samples.reduce((n, s) => n + s.latencyMs, 0) / samples.length) : null };
}
export function validateState(state) {
  if (!state || state.version !== 1 || !Number.isSafeInteger(state.updatedAt) || !Array.isArray(state.monitors) || state.monitors.length > 50) throw new Error('state');
  const ids = new Set();
  for (const m of state.monitors) {
    if (!m || typeof m.id !== 'string' || ids.has(m.id) || typeof m.name !== 'string' || typeof m.endpoint !== 'string' || !/^[a-f0-9]{64}$/.test(m.fingerprint) || !Array.isArray(m.samples) || m.samples.length > 720) throw new Error('state');
    ids.add(m.id);
    for (const s of m.samples) if (!s || typeof s.up !== 'boolean' || !Number.isSafeInteger(s.at) || !Number.isInteger(s.latencyMs) || s.latencyMs < 0 || !(s.status === null || Number.isInteger(s.status) && s.status >= 100 && s.status <= 599) || ![null, 'timeout', 'connection', 'unexpected-status'].includes(s.error)) throw new Error('state');
  }
  return state;
}
export async function loadState(file) {
  try {
    const stat = await lstat(file); if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16000000) throw new Error('state');
    return validateState(JSON.parse(await readFile(file, 'utf8')));
  } catch (e) { if (e.code === 'ENOENT') return null; throw new Error('state'); }
}
export async function atomicWrite(file, content) {
  const temp = file + '.' + randomUUID() + '.tmp';
  try { await writeFile(temp, content, { flag: 'wx', mode: 0o600 }); await rename(temp, file); }
  finally { await unlink(temp).catch(e => { if (e.code !== 'ENOENT') throw e; }); }
}
