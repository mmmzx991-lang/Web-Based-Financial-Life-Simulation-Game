# Deployment checklist

Use one Node.js 24 service with a persistent volume. Run staging with a separate volume and test identities. Do not share a writable data directory between processes, replicas, or releases. A static host cannot run the API. An ephemeral function filesystem will lose accounts and saves.

## Local staging

Run `docker compose up --build -d` from the repository root, then `docker compose ps`. Open http://127.0.0.1:3000/ and check that `/api/health` returns HTTP 200. This uses a named volume, separate from local npm saves. Stop with `docker compose down`. Adding `-v` would delete that volume. The container runs as the node user and needs a writable mount at `/app/data`.

Alternatively run `npm start` with `DATA_DIR` pointing to a persistent absolute directory. Default bind is 127.0.0.1 port 3000. Inside a managed container, use `HOST=0.0.0.0` and the host's assigned `PORT`. The supplied Compose file binds the host port to loopback only.

## Before inviting users

1. Put a TLS reverse proxy in front of the service. Set `PUBLIC_ORIGIN` to the exact public HTTPS origin without a trailing slash. Restart the service. Keep the API and web UI on the same origin. Enforce request limits at the proxy. The application's throttling uses the socket address, so users behind one proxy share a bucket.
2. To enable email, configure `MAIL_WEBHOOK` and `MAIL_SECRET` in the environment. The trusted HTTPS relay receives a POST with a Bearer secret and JSON fields `to`, `purpose` (verify or reset), `code` and `expiresMinutes` (15). Deliver the code privately. Test real delivery before advertising reset. Without these variables, login and in-session password changes work, but verification and reset delivery are disabled.
3. Back up the whole data directory with writes stopped. Restore the copy into a separate instance and verify login, original monthly history, an earned badge and a checkpoint resume. Keep the backup outside the public web root. Never commit a data directory or any secret.
4. With a fresh account, finish a stage, save, restart the service and reopen on another device. Verify ownership isolation, CSV, mobile layout, the 36/96 boundaries and request retries. Watch latency and disk usage. Test on a private URL before exposing production.
5. Roll back by stopping the service and restoring the matching build and pre-upgrade data snapshot. Preserve post-upgrade data separately first. A previous binary cannot read new plan saves.

For larger deployments move the account store, run states, and idempotency records into transactional storage before scaling horizontally.
