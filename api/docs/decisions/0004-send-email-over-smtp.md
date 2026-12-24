---
date: 2026-12-24
status: accepted
---

# 0004. Send email over SMTP

## Context

Homehood needs to send email, starting with the codes that confirm an email address. It is meant to be self-hosted, and the specs leave it to whoever runs an installation to decide whether it sends email at all. So the API has to work with whatever mail server or provider they have, and without one. Other ways of sending, such as the API of Amazon SES, may come later.

## Decision

- **A client and a provider**, in `src/integrations/email/`. `EmailClient` is what the modules use: it writes the message, as the standard library's `EmailMessage`, and turns any failure into one error. An `EmailProvider` only delivers it. The `EMAIL_PROVIDER` setting chooses the provider, and without it the installation sends no email.
- **SMTP** as the first provider, configured with the `SMTP_*` settings. Almost every mail service accepts it.
- **aiosmtplib** inside the SMTP provider. It is async, has no dependencies and is actively maintained.
- **Mailpit** in development: the `mailpit` service in `compose.yaml` receives every email and shows it in a web page.
- **The tests run their own SMTP server** with aiosmtpd, so they need neither Mailpit nor the network.

## Alternatives considered

- **A provider's HTTP API** (Resend, Amazon SES, Postmark): better delivery reports, but as the only option it would tie every installation to one service. Most also accept SMTP: with SES, set `SMTP_HOST` to its SMTP endpoint and use its SMTP credentials. One of these can still become a second provider.
- **fastapi-mail:** uses aiosmtplib underneath and adds templates and its own configuration. It brings many dependencies for a small amount of code we can own.
- **smtplib in a thread:** no dependency at all, but each email holds a thread, and a thread cannot be canceled when the timeout passes.

## Adding a provider

1. Write a subclass of `EmailProvider` in `providers/`, with its `deliver()`. Raise `EmailDeliveryError` for every failure, with a reason that is safe to log, and limit how long it waits.
2. Add its name to `EmailProviderName` in `src/core/config.py`, with the settings it needs and the check that they are present.
3. Add its case to `create_email_provider()` in `dependencies.py`. The type checker complains until it is there.

The modules and `EmailClient` do not change.

## Consequences

- An email is sent inside the request that asks for it, so a slow mail server makes that request slow, up to `SMTP_TIMEOUT_SECONDS`. Nothing is retried. Revisit with a background queue when emails are sent in bulk or must survive a failure.
- The server accepting a message does not mean that it was delivered. A message that bounces later is not reported to the API.
- Each message opens its own connection, which is simple and enough for the current volume.
- aiosmtpd has had no release since May 2024. It works on Python 3.14 and only the tests use it, so replacing it would not touch the application.
