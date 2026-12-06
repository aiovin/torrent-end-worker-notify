# torrent-end-worker-notify

<p align="left">
  <img src="images/image.png" alt="Notification example" width="500">
</p>

> [!NOTE]
> The same notifications can be sent by a single standalone Python script, no worker needed. This project exists mostly for fun and practice. Feel free to use the script instead: [scripts/standalone/README.md](scripts/standalone/README.md).

---

A tiny Cloudflare Worker that sends "download complete" notifications to Telegram or ntfy, plus a bash client for qBittorrent.

The client sends a JSON request with a Bearer token; the worker checks the token against Workers KV and forwards the message.

## Set up the worker

```bash
git clone https://github.com/aiovin/torrent-end-worker-notify.git
cd torrent-end-worker-notify
npm install

cp wrangler.jsonc.template wrangler.jsonc
npx wrangler login
```

Create the KV namespace for API tokens. Accept the default binding name (`torrent_notify_tokens`) and let it add the binding to `wrangler.jsonc`:

```bash
npx wrangler kv namespace create torrent_notify_tokens
```

Generate a token and add it to KV (the token must be 64 characters):

```bash
openssl rand -hex 32
```

```bash
npx wrangler kv key put --binding=torrent_notify_tokens --remote "GENERATED_API_TOKEN" '{"user":"USERNAME"}'
```

> [!NOTE]
> To revoke a token, delete its key:
> ```bash
> npx wrangler kv key delete --binding=torrent_notify_tokens --remote "GENERATED_API_TOKEN"
> ```

## Deploy

```bash
npx wrangler deploy
```

Wrangler prints the worker URL (`https://<name>.<your-subdomain>.workers.dev`); use it as `WORKER_URL` below. Now the worker is ready.

## Test the worker manually

You can check the deployed worker with plain `curl`, without the helper script:

```bash
curl -X POST "https://YOUR-WORKER.YOUR-SUBDOMAIN.workers.dev" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer GENERATED_API_TOKEN" \
  -d '{"name":"Ubuntu ISO","size":"4294967296","to":"ntfy","topic":"YOUR_NTFY_TOPIC"}'
```

A successful request returns HTTP `204` with no body, and the notification arrives.

For Telegram use `"to":"tg"` together with `"tg_token":"BOT_TOKEN"` and `"chat_id":"CHAT_ID"` instead of `topic`. An optional `"title"` field overrides the default notification title.

The helper script below builds this JSON for you (with proper escaping of quotes and special characters in torrent names) and keeps the long command out of qBittorrent's settings, so the qBittorrent command is just `notify.sh -- "%N" "%Z"`.

## Client script

Requires `bash`, `curl` and `jq`.

```bash
cp scripts/notify.sh.template scripts/notify.sh
chmod 700 scripts/notify.sh
```

Fill in the settings block at the top of `notify.sh` (worker URL, API token, and Telegram or ntfy details), then run:

```bash
scripts/notify.sh -- "Ubuntu ISO" 4294967296
```

In qBittorrent (Options → Downloads → Run external program on torrent finished):

```
/path/to/scripts/notify.sh -- "%N" "%Z"
```

> [!TIP]
> The optional `TITLE` setting (or `-j`/`--title`) overrides the notification title; if empty, the worker's default is used.

See `notify.sh --help` for all options.

## Local development

```bash
npx wrangler dev
```

Local KV is separate from the remote one; add test tokens with `--local` instead of `--remote`.

## Notes

- Telegram bot token, chat ID and ntfy topic are sent by the client in each request and are never stored by the worker.
- Tokens in KV are stored as plain text; only you have access to the namespace.
- `scripts/notify.sh` and `wrangler.jsonc` are in `.gitignore` so your secrets and IDs stay out of the repo.
