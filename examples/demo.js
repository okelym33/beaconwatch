import http from 'node:http';
import { mkdir } from 'node:fs/promises';
import { runRound } from '../src/cli.js';
import { validateConfig } from '../src/monitor.js';
const server = http.createServer((req, res) => {
  if (req.url === '/slow') { const timer = setTimeout(() => res.writeHead(200).end('slow'), 500); req.on('close', () => clearTimeout(timer)); }
  else res.writeHead(req.url === '/failure' ? 503 : 200).end('demo');
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  const base = `http://127.0.0.1:${server.address().port}`;
  const config = validateConfig({ monitors: [
    { id: 'workspace', name: 'Workspace API / 工作台 API', url: base + '/', timeoutMs: 1000 },
    { id: 'worker', name: 'Background worker / 背景工作', url: base + '/failure', timeoutMs: 1000 },
    { id: 'search', name: 'Search service / 搜尋服務', url: base + '/slow', timeoutMs: 80 }
  ] });
  await mkdir('data', { recursive: true });
  // All samples are real local probes. Demo history uses a separate folder.
  await mkdir('data/demo', { recursive: true });
  for (let i = 0; i < 4; i++) await runRound(config, 'data/demo');
  console.log('Demo complete / 範例完成\ndata/demo/status.zh-TW.html\ndata/demo/status.en.html\nHTTP 503 and timeout are intentional / 503 與逾時為刻意示範。');
} finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); }
