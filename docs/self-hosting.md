# Self-hosting & moving devices

## Container

Build and run Trackio with embedded PGlite (stored in `/app/apps/server/.pglite`) or Postgres (`DATABASE_URL`):

```sh
docker build --build-arg VITE_SERVER_URL=https://trackio.example.com -t trackio .

docker run -d --name trackio \
  -p 3000:3000 \
  -v trackio-data:/app/apps/server/.pglite \
  -e BETTER_AUTH_SECRET="$(openssl rand -hex 32)" \
  -e BETTER_AUTH_URL=https://trackio.example.com \
  trackio
```

Set `DATABASE_URL=postgres://user:pass@host:5432/trackio` to use Postgres instead of PGlite.

For password reset and email confirmation emails, set either `RESEND_API_KEY` or `BREVO_API_KEY` (and optionally `MAIL_FROM`, e.g. `Trackio <noreply@example.com>`) in the server environment.

## NixOS

`nix/trackio.nix` is the complete NixOS host configuration (Postgres, Caddy TLS, systemd service, nightly `pg_dump` via `restic` keeping 30 daily snapshots, and root-only secret files `/etc/trackio.env` for `BETTER_AUTH_SECRET`, `/etc/restic-env` for `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`, and `/etc/restic-password` for the restic repository password).

### Restore from backup

On the NixOS host (using the generated `restic-trackio` wrapper):

```sh
sudo systemctl stop trackio
sudo restic-trackio snapshots
(echo "SET ROLE trackio;"; sudo restic-trackio dump latest /trackio.sql) \
  | sudo -u postgres psql -v ON_ERROR_STOP=1 -d trackio
sudo systemctl start trackio
```

Into a fresh Postgres database on any machine (with `RESTIC_REPOSITORY`, `RESTIC_PASSWORD`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY` set in the environment):

```sh
createdb trackio
restic dump latest /trackio.sql | psql -v ON_ERROR_STOP=1 -d trackio
```

## Pointing the app at your server

Open **Settings → Account**, enter your server URL (e.g. `https://trackio.example.com`), and tap **Use server**. You can switch back with **Use default** or go local-only with **Leave server**.

## Moving all data to another device

- **With a server:** sign in on the new device to pull everything. To move from one server to another, switch the server URL in **Settings → Account** (local documents stay on the device with their sync sequence cleared) and sign up or sign in on the new server.
- **Without a server:** open **Settings → Data** and save a **Full backup (move device)** JSON file (includes all documents and tombstones). Import that file on the new device; documents merge by newest `updatedAt`.
