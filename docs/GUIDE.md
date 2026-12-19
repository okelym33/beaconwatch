# User guide and design

[繁體中文](GUIDE.zh-TW.md)

1. Copy the example config to the ignored `monitors.json`. Use unique stable IDs and non-secret display names. URL credentials are rejected. Query parameters are sent to the target but omitted from displayed endpoints; avoid secrets in URL paths and names.
2. Use `--once` to validate your endpoints. A failing health check returns 2; correct the target or accepted status range, not the test result.
3. Open either generated status HTML file directly. The other-language link works when both files stay together. Both are static snapshots; refresh the file after another round writes it.
4. Continuous mode waits after each completed round. Ctrl+C requests shutdown; active checks may take up to their configured timeout. No background service is installed.
5. Keep the data folder private. Back up `history.json` if you want to preserve samples. Use a new output directory for a clean history. Do not edit history while monitoring.

`src/monitor.js` owns validation, HTTP requests, bounded worker concurrency, history transformations and atomic writes. `src/report.js` escapes text and renders standalone HTML without scripts or external assets. `src/cli.js` owns the output lock, scheduling, CLI localization and exit codes. Raw response bodies are never stored. Each sample records a timestamp, latency, up/down, HTTP status and a small error code. Unknown connection errors are grouped into `connection` without leaking raw error text.

Future work, not implemented: webhook notifications, richer alert policy, time-weighted uptime, TLS-expiry checks, transactional snapshot directories and service installation. Gather real usage feedback before expanding.
