# OneNet Mini App

Independent Telegram Web App frontend for the OneNet project.

## Current status

- Mobile-first Persian RTL interface with a dark navy / cyan / silver design system.
- Telegram Web App SDK initialization and POST /auth/telegram integration.
- Read adapters for the current OneNet API: catalog, dashboard, wallet, orders, services, admin expansion points and support thread listing.
- No dependency on the One Smart repository, API, database, bot, assets, tokens or hosting.

## GitHub Pages

Enable **Settings → Pages → Deploy from a branch → main → / (root)**.

Expected site URL:
https://saeidtiger7724-svg.github.io/onenet-miniapp/

## API configuration

Edit config.js and set API_BASE to the public HTTPS origin of the **OneNet API only**. Never point it to the One Smart API or One Smart Pages domain.

The existing OneNet API currently has read endpoints and Telegram authentication. It does not yet expose secure order creation, wallet checkout, card-to-card payment submission, receipt review or fulfillment endpoints. The purchase buttons therefore remain intentionally inactive. Do not trust client-side prices or implement payment by writing directly from the browser to the database.

Before enabling live access:
1. Publish the OneNet API over HTTPS using a OneNet-owned hostname/tunnel.
2. Update the OneNet API CORS allowlist to include this Pages origin; remove any accidental One Smart origin from the OneNet CORS configuration.
3. Add and test server-side, idempotent checkout/payment routes using the canonical OneNet SQLite schema and inventory transactions.
4. Configure the OneNet Telegram bot menu button to this URL after the site is live.

## Local development

Serve this directory over HTTP (not file://). Set API_BASE in config.js only when a public HTTPS OneNet API is ready.

No bot token, API key, database file, private key or other secret belongs in this repository.
