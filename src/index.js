// Sends a notification via ntfy
async function sendNotify(topic, text, title = "Worker") {
  const r = await fetch("https://ntfy.sh/", {
    signal: AbortSignal.timeout(10000),
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic,
      title,
      message: text,
    }),
  });
  if (!r.ok) {
    const body = (await r.text()).slice(0, 200);
    throw new Error(`ntfy error: ${r.status} ${body}`);
  }
}

// Escapes characters that are special in Telegram HTML
function escapeHtml(s) {
  return s.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

// Sends a message via Telegram
async function sendTelegram(botToken, chatId, text) {
    const r = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        signal: AbortSignal.timeout(10000),
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text, parse_mode: "HTML" }),
      });
    if (!r.ok) {
      const body = (await r.text()).slice(0, 200);
      throw new Error(`Telegram error: ${r.status} ${body}`);
    }
}

// Formats a byte count into a human-readable string
function formatSize(sizeBytes) {
    if (Number.isNaN(sizeBytes)) return "n/a";

    const gb = sizeBytes / (1024 ** 3);
    if (gb >= 1000) {
        return `${(gb / 1024).toFixed(2)} TB`;
    } else if (gb >= 1) {
        return `${gb.toFixed(2)} GB`;
    } else {
        return `${(sizeBytes / (1024 ** 2)).toFixed(2)} MB`;
    }
}

export default {
  async fetch(request, env, ctx) {
    const auth = request.headers.get("Authorization") ?? "";
    const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";

    // Authenticate using the bearer token only
    const record = token.length === 64 ? await env.torrent_notify_tokens.get(token, "json") : null;
    if (!record || record.disabled) {
      return new Response("Unauthorized", {
        status: 401,
        headers: { "WWW-Authenticate": "Bearer" },
      });
    }

    // Allow POST requests only
    if (request.method !== "POST") {
      return new Response(null, { status: 405, headers: { Allow: "POST" } });
    }

    let data;
    try {
      // Parse the request body
      data = await request.json();
    } catch {
      return new Response("JSON body required", { status: 400 });
    }

    try {
      // Build the message
      const name = data.name ?? "n/a";
      const size = formatSize(Number(data.size));

      const title = data.title ? String(data.title).slice(0, 100) : "✅ Download complete!";
      const text = `📂 ${name}\n📦 ${size}`;

      // Dispatch the notification
      console.log(`Request from ${record.user}`);
      if (data.to === "tg") {
        if (!data.tg_token || !data.chat_id) {
          return new Response("tg_token and chat_id are required", { status: 400 });
        }
        // Send via Telegram
        await sendTelegram(data.tg_token, data.chat_id, `<b>${escapeHtml(title)}</b>\n${escapeHtml(text)}`);
      } else if (data.to === "ntfy") {
        if (!data.topic) {
          return new Response("topic is required", { status: 400 });
        }
        // Send via ntfy
        await sendNotify(data.topic, text, title);
      } else {
        return new Response("Unknown notification type", { status: 400 });
      }

      return new Response(null, { status: 204 });
    } catch (e) {
      console.error(e);
      const timeout = e.name === "TimeoutError";
      return new Response(timeout ? "Upstream timeout" : e.message, {
        status: timeout ? 504 : 502,
      });
    }
  },
};
