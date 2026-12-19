# Validation record

[繁體中文](VALIDATION.zh-TW.md)

2026-10-22, Windows, Node.js 24.17.0:

- Eight Node tests cover configuration rejection, real local HTTP statuses/redirects/timeouts, bounded history/reset rules, sample summaries, HTML escaping/localization, atomic persistence/corrupt-history refusal, full-round outputs, CLI help/exit codes and output locking.
- Syntax checks passed for all runtime modules.
- The demo performed four real local rounds across healthy, HTTP 503 and timeout endpoints and produced both report languages. The browser displayed the expected 1/3 healthy summary and switched between report languages successfully. Desktop layout inspected.

Limits: no real remote production endpoints were probed. Cross-platform CI is configured, not yet remotely executed. No production alerting, long-duration availability evidence, security audit or established adoption is claimed.
