# CSP nonce + admin gate

## What changed
- `lib/security/csp.ts`: `script-src` now uses a per-request nonce + `'strict-dynamic'` and no longer contains `'unsafe-inline'`. Without a nonce (dev only) the old behaviour is kept so HMR works. Added `generateNonce()` and `buildSiteCsp()`.
- `middleware.ts`: generates the nonce, sets `Content-Security-Policy` on the request (so Next.js tags its own scripts) and on the response.
- `next.config.ts`: the static CSP header was removed. Two CSPs would both apply and block each other.
- `app/layout.tsx`: passes the nonce to the `gtm-init` script and `GoogleTagManager`.
- `middleware.ts`: `/admin`, `/en/admin` and `/api/admin/*` return 404 when the request has no auth cookie and no `Authorization` header. Real authorization is unchanged (`AdminLayout`, `requireServerAdmin`).

## Not changed
- `style-src` still has `'unsafe-inline'` (inline `style=""` attributes from SSR/motion). Removing it needs visual testing.
- SPF, DMARC, CAA, MTA-STS, DKIM: DNS records, see `docs/DNS-EMAIL-SECURITY.md`.

## Check after deploy
1. `curl -sI https://sonnestra.io.vn/ | grep -i content-security-policy` should show `nonce-` and no `unsafe-inline` in `script-src`.
2. Open the site with DevTools console: look for "Refused to execute inline script". Check GTM, login, and the voice studio (onnxruntime worker).
3. `curl -s -o /dev/null -w '%{http_code}' https://sonnestra.io.vn/admin` should print 404.
