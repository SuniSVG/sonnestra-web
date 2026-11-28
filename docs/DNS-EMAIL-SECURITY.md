# DNS and email security records

These findings from the security scan live in **DNS**, not in the code, so they can only be fixed at your DNS host (Netlify DNS, Cloudflare, the `.vn` registrar, etc.).

The repo references **two domains**, and they need different records:

| Domain | Role in the code | Needs |
|---|---|---|
| `sonnestra.io.vn` | The website (`config/brand.ts` → `BRAND.domain`) | "This domain sends no email" records (section A) |
| `sonnestra.vn` | Email: `hotro@` (support, `security.txt` contact) and `noreply@` (Resend `RESEND_FROM_EMAIL`) | Real email auth records (section B) |

Do both. If the scan was run against only one of them, the other is still spoofable.

---

## A. `sonnestra.io.vn` (website only, sends no email)

Locking down a domain that never sends mail is the safest case: nothing legitimate can break.

| Type | Name | Value |
|---|---|---|
| TXT | `@` | `v=spf1 -all` |
| TXT | `_dmarc` | `v=DMARC1; p=reject; adkim=s; aspf=s;` |
| MX *(optional)* | `@` | `0 .` (RFC 7505 "null MX": declares the domain accepts no mail) |

> Only use this if nobody sends email *from an @sonnestra.io.vn address*. If someone does, tell me and we'll build a proper SPF instead.

## B. `sonnestra.vn` (sends via Resend, receives `hotro@`)

### 1. Resend (sending): SPF + DKIM
Add the domain in the Resend dashboard and copy the records from its **Records** tab **exactly as shown**. Resend's docs say newer domains may get CNAME records instead of TXT/MX, so do not hand-type values from this file. Typical shape:

| Type | Name | Purpose |
|---|---|---|
| MX | `send` | Bounce/complaint return path (Amazon SES) |
| TXT | `send` | SPF for the return path, e.g. `v=spf1 include:amazonses.com ~all` |
| TXT | `resend._domainkey` | DKIM public key |

Because Resend's SPF lives on the `send.` subdomain, it does not conflict with whatever hosts the `hotro@` mailbox.

### 2. Root SPF (for whoever hosts the `hotro@` mailbox)
Only one SPF record may exist per name (two = SPF `permerror`, which is worse than none). Use the provider's own include, for example Google Workspace: `v=spf1 include:_spf.google.com ~all`. **I don't know which mailbox provider you use**, so I haven't guessed.

### 3. DMARC: roll out in stages
| Stage | Value of TXT `_dmarc` | When |
|---|---|---|
| 1 | `v=DMARC1; p=none; rua=mailto:dmarc@sonnestra.vn; adkim=r; aspf=r;` | Now. Clears the scan finding and starts collecting reports |
| 2 | same with `p=quarantine; pct=100` | After ~2-4 weeks of reports showing only legitimate senders pass |
| 3 | same with `p=reject` | After a further clean period |

`p=none` removes the scan warning but does **not** stop spoofing by itself; stages 2 and 3 do. The `rua` address must be a mailbox you actually read (or a DMARC report service).

### 4. MTA-STS (optional, low priority)
Only worthwhile once you know who receives your mail. It needs a TXT `_mta-sts` record plus a policy file served over HTTPS at `mta-sts.sonnestra.vn/.well-known/mta-sts.txt` listing your mail provider's MX hosts. Skip until the mailbox provider is settled.

---

## C. CAA (both domains, at the apex)

Netlify issues and renews certificates with **Let's Encrypt**, and Netlify's own troubleshooting guide says certificate provisioning fails if a CAA record exists that doesn't include Let's Encrypt.

| Type | Name | Value |
|---|---|---|
| CAA | `@` | `0 issue "letsencrypt.org"` |
| CAA | `@` | `0 issuewild "letsencrypt.org"` |
| CAA *(optional)* | `@` | `0 iodef "mailto:hotro@sonnestra.vn"` |

**Before adding:** check who actually issued your current certificate (click the padlock → certificate → issuer). If a proxy/CDN such as Cloudflare sits in front of Netlify, the certificate visitors see may come from a different CA, and a wrong CAA record will break renewal and take the site down at the next renewal. If unsure, leave CAA for last. It is an informational finding.

---

## D. Verify

```bash
dig +short TXT sonnestra.io.vn
dig +short TXT _dmarc.sonnestra.io.vn
dig +short TXT _dmarc.sonnestra.vn
dig +short TXT send.sonnestra.vn
dig +short TXT resend._domainkey.sonnestra.vn
dig +short CAA sonnestra.io.vn
```
Resend also offers a checker at https://dns.email. Note that the scanner only tries "common" DKIM selectors, so it may keep reporting **"DKIM Not Detected"** even when Resend's `resend._domainkey` record is correct. Confirm DKIM in the Resend dashboard (status: Verified) instead.

## E. Scan items that are intentionally left as-is
- **Technology Stack Revealed:** the app already disables `X-Powered-By` (`poweredByHeader: false`). What remains (`Server: Netlify`, `x-nf-*`) is added by the hosting platform and can't be removed from the app.
- **Valid SSL, CDN/WAF Detected, security.txt Present:** already good.
