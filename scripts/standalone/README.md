# Standalone script

A self-contained Python script that notifies you via Telegram or ntfy when a qBittorrent download completes.

## Setup

Choose a directory for the script and its virtual environment, e.g. `mkdir -p ~/qb-notify && cd ~/qb-notify`.

Create a virtual environment and install the dependencies:

```bash
python3 -m venv venv
source venv/bin/activate
pip install aiogram==3.11.0 aiohttp-socks==0.11.0
deactivate
```

Download the template:

```bash
curl -o qb-notify-standalone.py https://raw.githubusercontent.com/aiovin/torrent-end-worker-notify/refs/heads/main/scripts/standalone/qb-notify-standalone.py.template
```

Replace the first line (`#!/path/to/your/venv/bin/python3`) with the path to the Python interpreter of your virtual environment (e.g. `#!/home/user/qb-notify/venv/bin/python3`).

Edit the settings at the top of the file:

| Var | Description |
| ----------- | ----------- |
|`NOTIFY_VIA`|Required. Notification type: "tg" or "ntfy"|
|`API_TOKEN`|Required for tg. Telegram bot token|
|`TELEGRAM_ID`|Required for tg. Your chat ID|
|`USE_PROXY_FOR_TG`|Optional. Send Telegram requests through a proxy|
|`USE_PROXY_FOR_NTFY`|Optional. Send ntfy requests through a proxy|
|`PROXY_URL`|Required only if one of the proxy options above is enabled|
|`NTFY_URL`|Required for ntfy. Full topic URL|
|`LOGFILE`|Required. Log file path (the directory must exist and be writable)|

Make it executable:

```bash
chmod 700 qb-notify-standalone.py
```

## qBittorrent

Options → Downloads → Run external program on torrent finished:

```
/path/to/qb-notify-standalone.py "%N" "%Z"
```
