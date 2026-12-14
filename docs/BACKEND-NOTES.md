# Accounts and saved games

One Node process serves `public/` and the same-origin API. The server calculates all outcomes. The 30-day session cookie is HttpOnly and SameSite=Lax. HTTPS or a configured HTTPS public origin enables Secure. Passwords use scrypt with a per-account salt. Tokens are stored as hashes. A guest can upgrade the same identity by registering before losing the session.

Changing a password requires the current password and revokes other sessions. Logout-all revokes the current session as well. Password recovery requires a previously verified email. Verification and reset codes are single use and expire after 15 minutes. Mail delivery needs an external relay described in [DEPLOYMENT](DEPLOYMENT.md).

## Single-writer files

- `v2-state.json` contains users, sessions and previous game records. Old anonymous v1 saves are not imported.
- `runs/<id>.json` contains a current game, owner, revision and index of completed request IDs.
- `runs/<id>/<requestId>.gz` holds a compressed action receipt. Its historical prefix is reconstructed from the append-only history. A receipt is flushed before the atomic run replacement. A write interruption before replacement may leave an unreferenced receipt. Only IDs in the committed index are replayed.
- All private reads, writes and reports check the owner. The browser sends the last revision. A stale new request gets 409. A known ID returns the original response before revision checking. A client should load the latest state when switching devices.
- Renaming and archiving preserve the game and its medals. Archiving does not delete data. Back up the entire directory, including receipts. The process loads saved games into memory on startup. Monitor storage growth and plan a database migration for sustained multi-user traffic.
