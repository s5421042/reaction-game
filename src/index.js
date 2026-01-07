function json(data, status = 200, origin = "*") {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

function bad(message, status = 400, origin = "*") {
  return json({ error: message }, status, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "*";

    // CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    if (url.pathname === "/api/ranking" && request.method === "GET") {
      const { results } = await env.DB
        .prepare("SELECT id, name, avg_ms, best_ms, created_at FROM scores ORDER BY avg_ms ASC, best_ms ASC, created_at ASC LIMIT 10")
        .all();
      return json(results || [], 200, origin);
    }

    if (url.pathname === "/api/score" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return bad("Invalid JSON", 400, origin);
      }

      const name = String(body.name || "Anonymous").slice(0, 24);
      const avg_ms = Number(body.avg_ms);
      const best_ms = Number(body.best_ms);

      if (!Number.isFinite(avg_ms) || !Number.isFinite(best_ms)) return bad("avg_ms/best_ms must be numbers", 400, origin);
      if (avg_ms < 1 || avg_ms > 5000 || best_ms < 1 || best_ms > 5000) return bad("ms out of range", 400, origin);

      await env.DB
        .prepare("INSERT INTO scores(name, avg_ms, best_ms) VALUES(?, ?, ?)")
        .bind(name, Math.round(avg_ms), Math.round(best_ms))
        .run();

      return json({ ok: true }, 200, origin);
    }

    return bad("Not found", 404, origin);
  },
};
