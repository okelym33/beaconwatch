# Beaconwatch

**Small HTTP checks. A clear, local record of what happened.**

![beaconwatch sample interface](docs/screenshots/en.png)

[繁體中文](README.zh-TW.md) · [User guide](docs/GUIDE.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

Beaconwatch checks HTTP/HTTPS endpoints, keeps bounded sample history and generates English and Traditional Chinese HTML status reports. It needs only Node.js 22+. No database, account, API key, browser automation or runtime dependencies.

**v0.1.0 — early-stage.** Inspired by demand for self-hosted monitoring demonstrated by [Uptime Kuma](https://github.com/louislam/uptime-kuma). This is an independent, narrower implementation; no upstream source was copied. No claim of feature parity, affiliation or existing adoption.

## See it work

```sh
npm run demo
```

On Windows use `npm.cmd run demo` if PowerShell blocks `npm.ps1`. No install is needed. The demo starts temporary services on loopback, performs four real rounds with HTTP 200, HTTP 503 and timeout examples, then stops them. Open `data/demo/status.zh-TW.html` or `data/demo/status.en.html` in your browser. These are real probe results, not production telemetry. Demo history is separate from normal output.

## Monitor your services

Copy `examples/monitors.example.json` to `monitors.json` and edit the URLs to services you operate or have permission to check:

```json
{
  "intervalSeconds": 60,
  "monitors": [
    {
      "id": "app",
      "name": "My service",
      "url": "http://127.0.0.1:4318/",
      "timeoutMs": 5000,
      "expectedStatus": [200, 299]
    }
  ]
}
```

```sh
# Check once; both report languages are generated automatically
node src/cli.js --config monitors.json --once --lang en

# Keep checking until Ctrl+C
node src/cli.js --config monitors.json --out data --lang en

# Chinese help
node src/cli.js --help --lang zh-TW
```

The included example points to Leafnote's local server; it only succeeds when Leafnote is running. One-shot exit codes: **0** all checks pass, **2** at least one fails, **1** invalid configuration or storage/runtime failure. A monitor failure in continuous mode is recorded, not a process exit.

## Features and exact semantics

- GET requests with up to four concurrent checks; inclusive expected-status range, default 200–299.
- Hard per-request timeout covers DNS, connection and response headers. Success means acceptable **headers received**, not a downloaded body or application correctness.
- Redirects are **not followed**; a 302 is down unless explicitly accepted. TLS certificate verification remains enabled.
- Keeps the last 720 samples per configured monitor. URL or expected-status changes reset that monitor's history; removed monitors disappear from the next snapshot.
- History is saved using a temporary file and rename. An exclusive directory lock prevents overlapping normal CLI runs.
- Generates script-free, escaped HTML snapshots with a language-switch link, recent sample bars, latest latency and sample success percentage.
- URL query strings/fragments are excluded from reports/history endpoints. Requests still use the complete configured URL. Paths, IDs and names remain visible.

`intervalSeconds` is a delay **after a round finishes**, not a precise wall-clock schedule. Process downtime, sleeping computers and skipped intervals create no samples. Percentages are **successful-sample ratios**, not time-weighted uptime or SLA measurements. Latency includes failed samples and is measured to headers, timeout or connection error. HTML reports do not auto-refresh or run checks.

## Limits

Configuration supports 1–50 monitors, IDs `[a-zA-Z0-9_-]` (1–64 characters), names up to 120 characters, timeout 50–30,000 ms and intervals 5–86,400 seconds. Only HTTP/HTTPS; no URL credentials, custom headers, login, retries, TCP/ping probes, TLS-expiry checks, notifications, authentication or hosted dashboard.

Treat configuration and output directories as trusted local files. This tool can reach private-network services because that is useful for local monitoring; it is **not an SSRF-safe remote API**. Do not expose it as an unauthenticated service or accept configurations from strangers. Reports may contain sensitive hostnames, paths and service names. Removing query strings is not comprehensive secret masking.

Each output file is replaced atomically, but the three files are not a single transaction. A report-write failure can leave history newer than a report; rerun after resolving it. A crash may leave `.beaconwatch.lock`; verify no process is running before manually removing it. History corruption fails closed; preserve the file and choose a new output folder. The demo does not acquire the CLI lock; do not run multiple demos in the same checkout simultaneously.

## Development

```sh
npm test
npm run check
```

Tests use local HTTP fixtures for statuses, redirects, timeout, history persistence and report escaping. See [validation](docs/VALIDATION.md) and [publishing](docs/PUBLISHING.md). CI is configured for Node 22/24 on Ubuntu and Windows; remote CI has not run until you upload the repository.

MIT licensed. Not affiliated with Uptime Kuma or OpenAI. Nothing is published automatically.
