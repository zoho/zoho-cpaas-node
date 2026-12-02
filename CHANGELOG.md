# Changelog

## 1.0.1 (2026-11-24)

### Features

- `SendMailClient` for transactional email: send, batch, template, and batch template.
- `SmsClient`, `WhatsAppClient`, and `VoiceClient` for messaging channels.
- `AuthenticationClient` with OAuth refresh-token handling.
- `AgentClient`, `DomainClient`, `SuppressionClient`, and `EmailLogsClient` for account APIs.
- Error classes: `SdkError`, `AuthenticationError`, `NetworkError`, `TimeoutError`, `ApiError`, `ValidationError`.
- `idempotencyKey` support for safely retrying send requests.
- Public TypeScript types exported from the package root.
- Requires Node.js 22 or later.
