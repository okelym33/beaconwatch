#!/usr/bin/env node
import path from 'node:path';
import { readFile, mkdir, open, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { validateConfig, checkAll, updateHistory, loadState, atomicWrite } from './monitor.js';
import { renderReport } from './report.js';
export async function runRound(config, directory) {
  const previous = await loadState(path.join(directory, 'history.json'));
  const results = await checkAll(config.monitors);
  const state = updateHistory(previous, config, results);
  await atomicWrite(path.join(directory, 'history.json'), JSON.stringify(state, null, 2));
  for (const lang of ['en', 'zh-TW']) await atomicWrite(path.join(directory, `status.${lang}.html`), renderReport(state, lang));
  return { state, results };
}
const help = lang => lang === 'en' ? `Beaconwatch 0.1.0 — local HTTP monitoring
Usage: node src/cli.js --config monitors.json [--once] [--out data] [--lang en|zh-TW]
--once exits 0 when all checks pass, 2 when a check fails, 1 on config/storage errors.
Without --once, checks repeat after each round plus intervalSeconds. Ctrl+C stops.
Reports: status.en.html, status.zh-TW.html. History: history.json.
Try npm run demo for real checks against temporary local example services.
` : `Beaconwatch 0.1.0 — 本機 HTTP 監測
用法：node src/cli.js --config monitors.json [--once] [--out data] [--lang en|zh-TW]
--once：全部正常結束碼 0、檢查失敗 2、設定或儲存錯誤 1。
未指定 --once 時，每輪完成後等待 intervalSeconds 秒再檢查。Ctrl+C 停止。
報告：status.en.html、status.zh-TW.html；歷史紀錄：history.json。
以 npm run demo 對暫時啟動的本機範例服務執行真實檢查。
`;
async function main(args) {
  let lang = args.includes('en') ? 'en' : 'zh-TW', configPath, out = 'data', once = false;
  if (!args.length || args.includes('--help')) { console.log(help(lang)); return; }
  while (args.length) {
    const arg = args.shift();
    if (arg === '--once') { once = true; continue; }
    if (!['--config', '--out', '--lang'].includes(arg)) throw new Error('args');
    const value = args.shift(); if (!value || value.startsWith('--')) throw new Error('args');
    if (arg === '--config') configPath = value;
    if (arg === '--out') out = value;
    if (arg === '--lang') { if (!['en', 'zh-TW'].includes(value)) throw new Error('args'); lang = value; }
  }
  if (!configPath) throw new Error('args');
  const config = validateConfig(JSON.parse(await readFile(configPath, 'utf8')));
  const directory = path.resolve(out); await mkdir(directory, { recursive: true });
  const lockPath = path.join(directory, '.beaconwatch.lock');
  let lock; try { lock = await open(lockPath, 'wx'); } catch (e) { if (e.code === 'EEXIST') throw new Error('lock'); throw e; }
  let stopped = false, wake;
  const stop = () => { stopped = true; wake?.(); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  try {
    do {
      const { results } = await runRound(config, directory);
      for (const r of results) console.log(`${r.up ? '●' : '×'} ${r.id} ${r.status ?? '—'} ${r.latencyMs}ms ${lang === 'en' ? (r.up ? 'UP' : 'DOWN') : (r.up ? '正常' : '異常')}`);
      console.log(`${lang === 'en' ? 'Reports' : '報告'}: ${directory}`);
      if (once) { process.exitCode = results.every(r => r.up) ? 0 : 2; break; }
      if (!stopped) await new Promise(resolve => { const timer = setTimeout(resolve, config.intervalSeconds * 1000); wake = () => { clearTimeout(timer); resolve(); }; });
    } while (!stopped);
  } finally { process.off('SIGINT', stop); process.off('SIGTERM', stop); await lock.close(); await unlink(lockPath); }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2)).catch(e => {
  const text = { config: 'Invalid monitor configuration / 監測設定無效', state: 'History is invalid; preserve it and use a new output folder / 歷史紀錄無效，請保留原檔並使用新的輸出資料夾', args: 'Invalid arguments; use --help / 參數無效，請使用 --help', lock: 'Another process holds the output lock. Remove a stale lock only after verifying it is stopped / 輸出資料夾已鎖定；確認沒有執行中的程序後才能移除殘留鎖定檔' };
  console.error('Beaconwatch: ' + (text[e.message] ?? `${e.code ?? 'ERROR'} — Check config path, permissions or JSON / 請檢查設定路徑、權限或 JSON`)); process.exitCode = 1;
});
