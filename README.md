# Zoho CPaaS (Formerly ZeptoMail) Node.js SDK

Node.js SDK for Zoho CPaaS: transactional email, WhatsApp, SMS, and Voice messaging, plus account management.

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Channel configuration](#channel-configuration)
- [Email](#email)
- [WhatsApp](#whatsapp)
- [SMS](#sms)
- [Voice](#voice)
- [Authentication](#authentication--one-client-per-scope)
- [Account management](#account-management)
  - [Agents](#-agent-management)
  - [Domains](#-domain-management)
  - [Suppression](#-suppression-management)
  - [Email logs](#-email-logs)
- [Error handling](#error-handling)
- [Contact](#contact)

---

## Installation

```bash
npm install zohocpaas
```

**Requirements:** Node.js ≥ 22. TypeScript types are included.

---

## Quick Start

```js
import { SendMailClient, WhatsAppClient, SmsClient, VoiceClient } from "zohocpaas";
// CommonJS: const { SendMailClient, WhatsAppClient, SmsClient, VoiceClient } = require("zohocpaas");

// Same API key for Email, WhatsApp, SMS, and Voice (raw key or `Zoho-enczapikey <key>`)
const email = new SendMailClient({ url: "api.zeptomail.com/", apiKey: "<api-key>" });
await email.sendMail({
    from: { address: "you@example.com", name: "Your App" },
    to: [{ email_address: { address: "user@example.com", name: "User" } }],
    subject: "Hello from Zoho CPaaS",
    htmlbody: "<p>Your first email.</p>",
});

const whatsapp = new WhatsAppClient({ apiKey: "<api-key>" });
await whatsapp.sendMessage({
    from: "+919000000001",
    to: "+919876543210",
    templateAlias: "order-shipped",
    mergeInfo: { name: "John", order_id: "1042" },
});

const sms = new SmsClient({ apiKey: "<api-key>" });
await sms.sendSms({
    senderKey: "<sms-sender-key>",
    to: [{ mobileNo: "+919876543210" }],
    templateAlias: "otp",
    mergeInfo: { otp: "4 8 2 9 1 3", minutes: "5" },
});

const voice = new VoiceClient({ apiKey: "<api-key>" });
await voice.placeCall({
    from: "+919876543210",
    to: "+919012345678",
    templateAlias: "payment-reminder-ivr",
    mergeInfo: { customer_name: "John", amount: "1250" },
});
```

Configure each channel before calling the APIs — see [Channel configuration](#channel-configuration).

| Area | Credential |
|---|---|
| Email, WhatsApp, SMS, Voice (send, logs) | API key (`apiKey`) |
| WhatsApp, SMS, Voice (templates) | OAuth (`Zeptomail.MailTemplates.*`) |
| Agents, domains, suppression, email logs | OAuth (`AuthenticationClient`, one scope per client) |

---

## Channel configuration

Configure each channel in the Zoho CPaaS console before calling the APIs:

| Channel | Setup guide |
|---|---|
| Email (add & verify domain) | [Domains](https://www.zoho.com/cpaas/help/domains.html) |
| WhatsApp | [WhatsApp](https://www.zoho.com/cpaas/help/whatsapp.html) |
| SMS | [SMS](https://www.zoho.com/cpaas/help/sms.html) |
| Voice | [Voice](https://www.zoho.com/cpaas/help/voice.html) |

```js
import { WhatsAppClient, SmsClient, VoiceClient, AuthenticationClient } from "zohocpaas";

// OAuth is needed only for the template APIs. Create it for the same data center as the client.
const smsAuth = new AuthenticationClient({
    clientId: "<client-id>",
    clientSecret: "<client-secret>",
    refreshToken: "<refresh-token>", // scope: Zeptomail.MailTemplates.* (or .All)
    dataCenter: "IN",
});

const whatsapp = new WhatsAppClient({ apiKey: "<api-key>", authenticationClient: whatsappAuth }); // whatsappAuth: dataCenter "US"
const sms = new SmsClient({ apiKey: "<api-key>", authenticationClient: smsAuth });
const voice = new VoiceClient({ apiKey: "<api-key>", authenticationClient: voiceAuth }); // voiceAuth: dataCenter "US"
```

### Credentials

| Operation | Credential |
|---|---|
| Email / WhatsApp / SMS / Voice send & logs | API key (`apiKey`; raw or `Zoho-enczapikey <key>`) |
| Templates | OAuth (`Zeptomail.MailTemplates.*`), same data center as the client |

- **API key:** from **Agents → SMTP/API → API key**. Pass the raw key or the full `Zoho-enczapikey <key>` value; the prefix is added when missing. Use the same `apiKey` on `SendMailClient`, WhatsApp, SMS, and Voice (`token` still works on `SendMailClient` as a fallback). The agent is implied by the key.
- **OAuth:** pass an `AuthenticationClient` created for the **same data center** as the client. One `AuthenticationClient` per data center can be shared by the channel clients in that region, because every channel uses the same `Zeptomail.MailTemplates.*` scope.
- A single channel client can hold both credentials, as `sms` does above: the API key is used for sending and logs, and OAuth for templates.
- Calling a method without the credential it needs rejects with an `AuthenticationError` before any request is made.

### Supported data centers

| Client | Data centers | Default |
|---|---|---|
| `WhatsAppClient` | `US`, `IN`, `EU`, `AU`, `JP` | `US` |
| `SmsClient` | `IN` | `IN` |
| `VoiceClient` | `US`, `IN`, `EU`, `AU` | `US` |

Unsupported `dataCenter` → `ValidationError`. `dataCenter` must match `authenticationClient` when both are set.

Log filters `dateFrom` / `dateTo`: `Date`, timestamp, `dd/MM/yyyy, hh:mm AM`, or ISO `yyyy-MM-ddTHH:mm:ss`. Max **50** rows per log page.

---

## Email

`SendMailClient` options: `url` (e.g. `api.zeptomail.com/`), `apiKey` (raw API key or `Zoho-enczapikey <key>`; `token` is accepted as a fallback), optional `timeout` (default 30s), or `domain` instead of `url`.

### Send mail

```js
await client.sendMail({
    from: { address: "sender@example.com", name: "Sender" },
    to: [
        { email_address: { address: "to@example.com", name: "Recipient" } }
    ],
    reply_to: [{ address: "reply@example.com", name: "Reply" }],
    cc: [{ email_address: { address: "cc@example.com", name: "CC" } }],
    bcc: [{ email_address: { address: "bcc@example.com", name: "BCC" } }],
    subject: "Sending with Zoho CPaaS",
    htmlbody: "<strong>Easy to do from anywhere, with Node.js</strong>",
    textbody: "Easy to do from anywhere, with Node.js",
    track_clicks: true,
    track_opens: true,
    client_reference: "<client reference>",
    mime_headers: { "X-Zylker-User": "test-xxxx" },
    attachments: [
        { content: "<base64>", mime_type: "image/jpg", name: "report.jpg" },
        { file_cache_key: "<File Cache Key>", name: "cached-file" }
    ],
    inline_images: [
        { content: "<base64>", mime_type: "image/jpg", cid: "img-header" },
        { file_cache_key: "<File Cache Key>", cid: "img-footer" }
    ],
    idempotencyKey: "order-1042-email-otp" // optional, max 100 characters
});
```

#### Idempotency key

Optional `idempotencyKey` (string, max 100). Sent as `idempotency_key`. Invalid values throw `ValidationError` before the HTTP call.

| Client | Methods |
|---|---|
| `SendMailClient` | `sendMail`, `sendBatchMail`, `sendMailWithTemplate`, `mailBatchWithTemplate` |
| `WhatsAppClient` | `sendMessage` |
| `SmsClient` | `sendSms`, `sendBatchSms` |
| `VoiceClient` | `placeCall` |


### Send batch mail

Up to **500** recipients. Use `{{placeholders}}` in content fields; values come from each recipient's `merge_info`, or top-level `merge_info` as fallback.

```js
await client.sendBatchMail({
    from: { address: "sender@example.com", name: "Sender" },
    to: [
        {
            email_address: { address: "alice@example.com", name: "Alice" },
            merge_info: { name: "Alice", company: "Acme" }  // per-recipient values
        },
        {
            email_address: { address: "bob@example.com", name: "Bob" },
            merge_info: { name: "Bob", company: "Globex" }
        },
        {
            email_address: { address: "carol@example.com", name: "Carol" }
            // no merge_info — falls back to top-level merge_info below
        }
    ],
    // Top-level merge_info: used as fallback for recipients without their own
    merge_info: { name: "Customer", company: "Your Company" },
    reply_to: [{ address: "reply@example.com", name: "Reply" }],
    subject: "Hi {{name}}, a message from {{company}}",
    htmlbody: "<p>Hi {{name}}, welcome to {{company}}.</p>",
    textbody: "Hi {{name}}, welcome to {{company}}.",
    track_clicks: true,
    track_opens: true,
    client_reference: "ref-{{name}}",
});
```

> **Limit:** A single batch request supports up to 500 recipients. To request a higher limit, contact [support@zohocpaas.com](mailto:support@zohocpaas.com).

### Send template mail

Dashboard template: set `template_key`, `template_alias`, and/or `mail_template_key`.

```js
await client.sendMailWithTemplate({
    template_key: "<template key>",
    template_alias: "<template alias>",
    from: { address: "sender@example.com", name: "Sender" },
    to: [{ email_address: { address: "to@example.com", name: "Recipient" } }],
    cc: [{ email_address: { address: "cc@example.com", name: "CC" } }],
    bcc: [{ email_address: { address: "bcc@example.com", name: "BCC" } }],
    reply_to: [{ address: "reply@example.com", name: "Reply" }],
    merge_info: { contact_number: "8787xxxxxx789", company: "example.com" },
    client_reference: "<client reference>",
    mime_headers: { "X-Test": "test" }
});
```

### Send batch template mail

Template batch send — same **500**-recipient and `merge_info` rules as `sendBatchMail`.

```js
await client.mailBatchWithTemplate({
    template_key: "<template key>",
    template_alias: "<template alias>",
    from: { address: "sender@example.com", name: "Sender" },
    to: [
        {
            email_address: { address: "alice@example.com", name: "Alice" },
            merge_info: { contact: "9600000023", company: "Acme" } // per-recipient
        },
        {
            email_address: { address: "bob@example.com", name: "Bob" },
            // no merge_info — falls back to top-level merge_info below
        }
    ],
    // Top-level merge_info: fallback for recipients without their own
    merge_info: { contact: "0000000000", company: "Default Co." },
    reply_to: [{ address: "reply@example.com", name: "Reply" }],
    client_reference: "<client reference>",
    mime_headers: { "X-Test": "test" }
});
```

> **Limit:** A single batch request supports up to 500 recipients. To request a higher limit, contact [support@zohocpaas.com](mailto:support@zohocpaas.com).

---

## WhatsApp

```js
await whatsapp.sendMessage({
    from: "+919000000001",
    to: "+919876543210",
    templateAlias: "order-shipped",
    mergeInfo: { name: "John", order_id: "1042" },
    tag: "orders",
    clientReference: "order-1042",
    idempotencyKey: "order-1042-whatsapp", // optional, max 100 characters
});

await whatsapp.getAllLogs({ status: "delivered", tag: ["orders"], batchStats: true });
await whatsapp.getLogDetails({ messageId: "<message-id>" });

await whatsapp.getAllTemplates({ limit: 20 });
await whatsapp.getTemplate({ templateKey: "<template-key>" });
await whatsapp.addTemplate({
    templateName: "Order confirmation",
    templateAlias: "order-confirm",
    entityKey: "<waba-id>",
    languageCode: "en_US",
    category: "utility",
    headerType: "TEXT",
    headerText: "Order update",
    bodyText: "Hi {{name}}, your order #{{order_id}} is confirmed.",
    buttons: [{ url_button: { button_text: "Track", button_value: "https://example.com/track" } }],
});
await whatsapp.deleteTemplates({ templateKeys: ["<template-key>"] });
```

WhatsApp templates start `in-review` (Meta approval). `updateTemplate` is not available.

---

## SMS

```js
// Send
await sms.sendSms({
    senderKey: "<sms-sender-key>",
    to: [{ mobileNo: "+919876543210" }],
    templateAlias: "otp",
    mergeInfo: { otp: "4 8 2 9 1 3", minutes: "5" },
    clientReference: "login-1042",
    idempotencyKey: "login-1042-sms", // optional, max 100 characters
});

// Batch: 1 to 2000 recipients, each with its own merge values
await sms.sendBatchSms({
    senderKey: "<sms-sender-key>",
    templateAlias: "payment-reminder",
    to: [
        { mobileNo: "+919876543210", mergeInfo: { name: "John", due: "1250" } },
        { mobileNo: "+919876543211", mergeInfo: { name: "Vincy", due: "3400" } },
    ],
});

// Logs
await sms.getAllLogs({ limit: 20, status: "delivered", recipient: "+919876543210" });
await sms.getLogDetails({ messageId: "<message-id>" });

// Templates
await sms.getAllTemplates({ offset: 0, limit: 20, status: "approved" });
await sms.getTemplate({ templateKey: "<template-key>" });
await sms.addTemplate({
    templateName: "Payment reminder",
    templateAlias: "payment-reminder",
    entityKey: "<sms-sender-key>",
    content: "Hi {{name}}, your payment of {{due}} is due.",
});
await sms.updateTemplate({ templateKey: "<template-key>", content: "Updated content" });
await sms.deleteTemplates({ templateKeys: ["<template-key>"] }); // resolves with no value
```

---

## Voice

```js
// Place a call from a template, or from plain text with `messageContent`
await voice.placeCall({
    from: "+919876543210",
    to: "+919012345678",
    templateAlias: "payment-reminder-ivr",
    mergeInfo: { customer_name: "John", amount: "1250" },
    language: "en",
    voiceGender: "female",
    idempotencyKey: "order-1042-call", // optional, max 100 characters
});

await voice.getAllCallLogs({ status: "answered", limit: 20 });
await voice.getCallDetails({ messageId: "<message-id>" });
await voice.getVoiceNumbers({ status: "approved" });

await voice.getAllTemplates();
await voice.getTemplate({ templateKey: "<template-key>" });
await voice.addTemplate({
    templateName: "Appointment Reminder",
    templateAlias: "appointment-reminder",
    entityKey: "<agent-key>",
    content: { start_node: "reminder_prompt", nodes: { /* IVR flow */ } },
});
await voice.updateTemplate({ templateKey: "<template-key>", content: { /* IVR flow */ } });
await voice.deleteTemplates({ templateKeys: ["<template-key>"] });
```

---

## Authentication — one client per scope

Use a separate `AuthenticationClient` per scope (refresh tokens are not interchangeable across clients).

| Client | Specific scopes | All-access scope |
|---|---|---|
| `AgentClient` | `Zeptomail.MailAgents.READ`<br>`Zeptomail.MailAgents.CREATE`<br>`Zeptomail.MailAgents.UPDATE`<br>`Zeptomail.MailAgents.DELETE` | `Zeptomail.MailAgents.All` |
| `DomainClient` | `Zeptomail.Domains.READ`<br>`Zeptomail.Domains.CREATE`<br>`Zeptomail.Domains.UPDATE`<br>`Zeptomail.Domains.DELETE` | `Zeptomail.Domains.All` |
| `SuppressionClient` | `Zeptomail.Suppressions.READ`<br>`Zeptomail.Suppressions.CREATE`<br>`Zeptomail.Suppressions.UPDATE`<br>`Zeptomail.Suppressions.DELETE` | `Zeptomail.Suppressions.All` |
| `EmailLogsClient` | `Zeptomail.email.READ` | — |

Prefer specific scopes for least privilege, or `*.All` for full access on that client.

```js
import { AuthenticationClient } from "zohocpaas";

// One AuthenticationClient per scope — do NOT share across different clients
const agentAuth = new AuthenticationClient({
    clientId: "<your-client-id>",
    clientSecret: "<your-client-secret>",
    refreshToken: "<agent-scoped-refresh-token>",
    dataCenter: "US", // "US" | "EU" | "IN" | "AU" | "JP" | "CN"
    timeout: 30_000,
    bufferMs: 300_000,
    apiVersion: "v1.1",
});

// Separate instances per scope:
const domainAuth     = new AuthenticationClient({ ... });
const suppressionAuth = new AuthenticationClient({ ... });
const emailLogsAuth  = new AuthenticationClient({ ... });
```

Each REST client accepts its `AuthenticationClient` via the constructor, or you can set it later:

```js
const agents = new AgentClient({ authenticationClient: agentAuth });

// Or set after construction:
agents.setAuthenticationClient(agentAuth);
```

### Rotating a refresh token

```js
agentAuth.updateCredentials({ refreshToken: "<new-refresh-token>" });
```

### Pre-warming the token at startup

```js
await agents.authenticate({ force: true });
```

### Disabling auto-refresh

```js
const agents = new AgentClient({
    authenticationClient: agentAuth,
    autoAuthenticate: false, // you are responsible for calling refreshAccessToken()
});

await agentAuth.refreshAccessToken(); // call this before making requests
```

---

## Account management

OAuth clients for agents, domains, suppressions, and email logs. Use a separate `AuthenticationClient` per scope — see [Authentication](#authentication--one-client-per-scope).

## 🧩 Agent Management

```js
import { AgentClient } from "zohocpaas";

const agents = new AgentClient({ authenticationClient: agentAuth });
```

### List all agents

> **Required scope:** `Zeptomail.MailAgents.READ` or `Zeptomail.MailAgents.All`

```js
const { data } = await agents.getAllAgents();
// data: Agent[]
```

### Add an agent

> **Required scope:** `Zeptomail.MailAgents.CREATE` or `Zeptomail.MailAgents.All`

```js
const { data } = await agents.addAgent({
    agentName: "My Agent",
    description: "Production sending agent",
});
// data: Agent
```

### Update an agent

> **Required scope:** `Zeptomail.MailAgents.UPDATE` or `Zeptomail.MailAgents.All`

```js
const { data } = await agents.updateAgent({
    agentKey: "<mailagent-key>",
    agentName: "Updated Name",
    description: "Updated description",
});
```

### Delete an agent

> **Required scope:** `Zeptomail.MailAgents.DELETE` or `Zeptomail.MailAgents.All`

**Note:** Only `shutdown` agents can be deleted (shut down in the dashboard first).

```js
await agents.deleteAgent({ agentKey: "<mailagent-key>" });
```

### API Keys

```js
// List API keys
// scope: Zeptomail.MailAgents.READ or .All
const { data } = await agents.getAPIKeys({ agentKey: "<mailagent-key>" });

// Revoke an API key
// scope: Zeptomail.MailAgents.DELETE or .All
await agents.revokeAPIKey({ agentKey: "<mailagent-key>", id: "<api-key-id>" });
```

### SMTP Passwords

```js
// List SMTP passwords
// scope: Zeptomail.MailAgents.READ or .All
const { data } = await agents.getSMTPList({ agentKey: "<mailagent-key>" });

// Generate a new SMTP password
// scope: Zeptomail.MailAgents.CREATE or .All
const { data } = await agents.generateSMTPPassword({ agentKey: "<mailagent-key>" });
// data.password contains the plaintext password — store it securely, it won't be shown again

// Delete an SMTP password
// scope: Zeptomail.MailAgents.DELETE or .All
await agents.deleteSMTPPassword({
    agentKey: "<mailagent-key>",
    passwordId: "<password-id>",
});
```

---

## 🌐 Domain Management

```js
import { DomainClient } from "zohocpaas";

const domains = new DomainClient({ authenticationClient: domainAuth });
```

### List all domains

> **Required scope:** `Zeptomail.Domains.READ` or `Zeptomail.Domains.All`

```js
const { data } = await domains.getAllDomains();
// data: DomainSummary[]
```

### Get domain details

> **Required scope:** `Zeptomail.Domains.READ` or `Zeptomail.Domains.All`

```js
const { data } = await domains.getDomainDetails({ domainKey: "<domain-key>" });
// data: DomainDetail[]  (includes DKIM and CNAME records)
```

### Add a domain

> **Required scope:** `Zeptomail.Domains.CREATE` or `Zeptomail.Domains.All`

```js
const { data } = await domains.addDomain({
    domainName: "mail.example.com",
    bounceDomainPrefix: "bounce", // forms bounce.mail.example.com
    agentKeys: ["<mailagent-key>"], // optional
});
// data.dkim and data.cname contain the DNS records to configure
```

### Update a domain

> **Required scope:** `Zeptomail.Domains.UPDATE` or `Zeptomail.Domains.All`

```js
const { data } = await domains.updateDomain({
    domainKey: "<domain-key>",
    newDomainName: "mail2.example.com",          // optional
    newBounceDomainPrefix: "bounce2",             // optional
    associateAgents: ["<mailagent-key>"],         // optional
    disassociateAgents: ["<other-mailagent-key>"], // optional
});
```

### Verify a domain

> **Required scope:** `Zeptomail.Domains.UPDATE` or `Zeptomail.Domains.All`

Add DKIM/CNAME from `addDomain` or `getDomainDetails` to DNS first.

```js
const { data } = await domains.verifyDomain({ domainKey: "<domain-key>" });
// data.status will be "verified" if DNS records are correct
```

### Delete a domain

> **Required scope:** `Zeptomail.Domains.DELETE` or `Zeptomail.Domains.All`

```js
await domains.deleteDomain({ domainKey: "<domain-key>" });
```

---

## 🚫 Suppression Management

```js
import { SuppressionClient } from "zohocpaas";

const suppression = new SuppressionClient({ authenticationClient: suppressionAuth });
```

### List suppression entries

> **Required scope:** `Zeptomail.Suppressions.READ` or `Zeptomail.Suppressions.All`

```js
const response = await suppression.getSuppressionList({
    dndType: "email", // "email" | "domain"
    // All filters below are optional:
    dateFrom: new Date("2024-01-01"),
    dateTo: "2024-12-31",
    offset: 0,
    limit: 50,
    agentKey: "<mailagent-key>",
    searchValue: "user@example.com",
});
```

### Add suppression entries

> **Required scope:** `Zeptomail.Suppressions.CREATE` or `Zeptomail.Suppressions.All`

```js
await suppression.addSuppressionEntry({
    dndType: "email",
    values: ["blocked@example.com", "spam@test.com"],
    action: "reject",                      // "reject" | "suppress" | "suppress_tracking"
    agentKeys: ["<mailagent-key>"],        // optional — applies to all agents if omitted
    description: "Bounced addresses",      // optional
});
```

> **Note:** `"suppress_tracking"` is only valid when `dndType` is `"email"`.

### Update suppression entries

> **Required scope:** `Zeptomail.Suppressions.UPDATE` or `Zeptomail.Suppressions.All`

```js
await suppression.updateSuppressionEntry({
    dndType: "email",
    values: ["blocked@example.com"],
    action: "suppress",
});
```

### Delete suppression entries

> **Required scope:** `Zeptomail.Suppressions.DELETE` or `Zeptomail.Suppressions.All`

```js
await suppression.deleteSuppressionEntry({
    dndType: "domain",
    values: ["spam.com", "malicious.org"],
});
```

---

## 📋 Email logs

```js
import { EmailLogsClient } from "zohocpaas";

const logs = new EmailLogsClient({ authenticationClient: emailLogsAuth });
```

### List email logs

**Scope:** `Zeptomail.email.READ`

```js
const response = await logs.getAllEmailLogs({
    mailAgentKey: "<mailagent-key>",
    requestId: "<request-id>",
    dateFrom: new Date("2024-06-01"),
    dateTo: new Date("2024-06-30"),
    from: "sender@example.com",
    to: "recipient@example.com",
    cc: "cc@example.com",
    bcc: "bcc@example.com",
    recipient: "any@example.com", // matches to / cc / bcc
    subject: "Welcome",
    clientReference: "<client-ref>",
    offset: 0,
    limit: 100,
    isHardBounced: false,
    isSoftBounced: false,
    isMailFailure: false,
    isDelivered: true,
});
```

### Get full details for a single email

**Scope:** `Zeptomail.email.READ`

```js
const response = await logs.getEmailDetails({
    emailReference: "<email-reference-id>",
});
```

---

## Error handling

| Error | Typical cause |
|---|---|
| `ValidationError` | Invalid or missing parameters (including `idempotencyKey`) before HTTP |
| `AuthenticationError` | OAuth refresh failed, or channel method missing API key / OAuth |
| `ApiError` | HTTP error response (`status`, response body on the error) |
| `TimeoutError` | Request or token refresh timed out |
| `NetworkError` | No connectivity |
| `SdkError` | Shared base for all of the above |

`SendMailClient` does not use OAuth (no `AuthenticationError`). Use `instanceof` on the error classes imported from `zohocpaas`.

```js
import {
    SdkError,
    AuthenticationError,
    ApiError,
    NetworkError,
    TimeoutError,
    ValidationError,
} from "zohocpaas";

try {
    await client.sendMail({ /* ... */ });
} catch (err) {
    if (err instanceof ValidationError) { /* fix parameters */ }
    else if (err instanceof ApiError) { /* API rejected the request */ }
    else if (err instanceof TimeoutError) { /* retry or increase timeout */ }
    else if (err instanceof NetworkError) { /* connectivity */ }
    else if (err instanceof AuthenticationError) { /* OAuth or channel credentials */ }
    else if (err instanceof SdkError) { /* other SDK error */ }
}
```

---

## Contact

For issues or assistance with this SDK, contact [support@zohocpaas.com](mailto:support@zohocpaas.com).
