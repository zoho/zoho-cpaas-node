# Changelog

## [1.0.2] - 2026-12-03

### Breaking

- `NetworkError` and `TimeoutError` no longer extend `AuthenticationError`. Both now extend the new `SdkError` base. Code that caught `AuthenticationError` for network or timeout failures should catch `NetworkError`, `TimeoutError`, or `SdkError` instead.
- The empty-credential message from `SendMailClient` changed from `Send Mail token cannot be empty` to `API key cannot be empty`. Update any code that matches the message text.

### Added

- `SdkError` base class, exported from the package. Every error the SDK throws extends it, so `err instanceof SdkError` matches all of them.
- `SendMailClient` accepts `apiKey`, the same credential used by the WhatsApp, SMS, and Voice `apiKey` option. `token` still works as a fallback. When both are set, `apiKey` is used.

### Fixed

- `SendMailClient`: when `url` contained `/v1.1`, every send method (`sendMail`, `sendBatchMail`, `sendMailWithTemplate`, `mailBatchWithTemplate`) was posted to the same endpoint. Each method now uses its own path. URLs without a trailing slash and URLs with a plain-HTTP scheme are also handled correctly.
- Path parameters (domain key, agent key, email reference, suppression type) are URL-encoded.
- Suppression email and domain validation no longer backtracks exponentially on long input. Accepted inputs are unchanged for the tested samples.

### Changed

- Documentation: Quick Start shows Email, WhatsApp, SMS, and Voice side by side. Added a channel configuration section with setup links, and a single credential table.

## [1.0.1] - 2026-11-24

### Changed

- Documentation update.

## [1.0.0] - 2026-11-23

### Added

- First release under the `zohocpaas` name, the Zoho CPaaS rename of the ZeptoMail Node.js SDK.
- Email (`SendMailClient`), WhatsApp, SMS, and Voice clients.
- Account APIs: `AgentClient`, `DomainClient`, `SuppressionClient`, and `EmailLogsClient`, authenticated with OAuth through `AuthenticationClient`.
