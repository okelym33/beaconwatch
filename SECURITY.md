# Security policy

[繁體中文](SECURITY.zh-TW.md)

The current 0.1.x line receives fixes. This project has not undergone an independent security audit.

The trusted local configuration can target private network services. This is not an SSRF-safe API. No response bodies are stored, but reports disclose names and endpoint paths. Query stripping is not comprehensive secret masking. Do not accept untrusted configurations or expose the CLI as an unauthenticated remote service. Keep TLS verification enabled.

Before public release, the owner should enable GitHub private vulnerability reporting. Report flaws through **Security → Report a vulnerability** when available. Otherwise open an issue requesting a private contact channel, without sensitive details. Do not disclose real secrets or personal data. No response-time guarantee is offered.
