import { nsRequest } from "./ns.js";
import { runDue, serverAction } from "./sync.js";
// Eduarte Tools - agenda-server (Cloudflare Worker + D1)
//
// POST   /api/feeds          -> nieuwe agenda-link: { id, token }
// PUT    /api/feeds/:id      -> rooster bijwerken: { from, to, events } (Authorization: Bearer <token>)
// DELETE /api/feeds/:id      -> agenda-link verwijderen (Authorization: Bearer <token>)
// GET    /cal/:id.ics        -> de agenda zelf, voor Outlook / Google / Apple

import { cleanFeed, mergeEvents, randomId, sha256, toIcs } from "./feed.js";
import { WIDGET_ICON, widgetHtml, widgetManifest } from "./widget.js";

const ID_PATTERN = /^[A-Za-z0-9_-]{32}$/;
const MAX_BODY = 600_000;
// Nieuwe agenda-links per uur, per IP-adres en in totaal (tegen volspammen van de database)
const CREATE_LIMIT_PER_IP = 5;
const CREATE_LIMIT_TOTAL = 300;
const HOUR = 3_600_000;
let creationsTableReady = false;

async function allowCreate(env, request, now) {
  if (!creationsTableReady) {
    await env.DB.prepare("CREATE TABLE IF NOT EXISTS feed_creations (ip_hash TEXT NOT NULL, created_at INTEGER NOT NULL)").run();
    creationsTableReady = true;
  }
  const ip = request.headers.get("CF-Connecting-IP") || "onbekend";
  const ipHash = await sha256(`feed-create:${ip}`);
  const row = await env.DB.prepare(
    "SELECT COUNT(*) AS total, COALESCE(SUM(ip_hash = ?), 0) AS mine FROM feed_creations WHERE created_at >= ?"
  ).bind(ipHash, now - HOUR).first();
  if (Number(row?.mine) >= CREATE_LIMIT_PER_IP || Number(row?.total) >= CREATE_LIMIT_TOTAL) return false;
  await env.DB.prepare("INSERT INTO feed_creations (ip_hash, created_at) VALUES (?, ?)").bind(ipHash, now).run();
  return true;
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Cache-Control": "no-store", "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
}

async function authorized(env, id, request) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return null;
  const row = await env.DB.prepare("SELECT token_hash, events FROM feeds WHERE id = ?").bind(id).first();
  if (!row || row.token_hash !== await sha256(token)) return null;
  return row;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, PUT, DELETE",
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
        },
      });
    }

    if (path === "/api/ns/stations" || path === "/api/ns/trip") {
      return nsRequest(request, env, path);
    }

    if (request.method === "POST" && path === "/api/feeds") {
      const now = Date.now();
      if (!await allowCreate(env, request, now)) {
        return json({ error: "Te veel nieuwe agenda-links aangemaakt. Probeer het over een uur opnieuw." }, 429);
      }
      const id = randomId(24);
      const token = randomId(32);
      await env.DB.prepare("INSERT INTO feeds (id, token_hash, events, created_at, updated_at) VALUES (?, ?, '[]', ?, ?)")
        .bind(id, await sha256(token), now, now).run();
      return json({ id, token }, 201);
    }

    const syncMatch = /^\/api\/feeds\/([A-Za-z0-9_-]{32})\/server$/.exec(path);
    if (syncMatch) {
      const id=syncMatch[1];
      if (!await authorized(env,id,request)) return json({error:"Ongeldige agenda-link."},403);
      try { return await serverAction(request,env,id,json); }
      catch { return json({error:"De serverkoppeling is tijdelijk niet beschikbaar."},503); }
    }

    const apiMatch = /^\/api\/feeds\/([^/]+)$/.exec(path);
    if (apiMatch && ID_PATTERN.test(apiMatch[1])) {
      const id = apiMatch[1];
      const row = await authorized(env, id, request);
      if (!row) return json({ error: "Onbekende of ongeldige agenda-link." }, 403);

      if (request.method === "DELETE") {
        await env.DB.prepare("DELETE FROM feeds WHERE id = ?").bind(id).run();
        return json({ success: true });
      }

      if (request.method === "PUT") {
        const job=await env.DB.prepare("SELECT 1 FROM calendar_jobs WHERE feed_id=?").bind(id).first();
        if (job) return json({error:"Deze agenda wordt door de server bijgewerkt."},409);
        const body = await request.text();
        if (body.length > MAX_BODY) return json({ error: "Te veel gegevens." }, 413);
        let feed;
        try { feed = cleanFeed(JSON.parse(body)); } catch { feed = null; }
        if (!feed) return json({ error: "Ongeldig rooster. Werk Eduarte Tools bij naar de nieuwste versie." }, 400);
        const events = mergeEvents(JSON.parse(row.events || "[]"), feed);
        await env.DB.prepare("UPDATE feeds SET events = ?, updated_at = ? WHERE id = ?")
          .bind(JSON.stringify(events), Date.now(), id).run();
        return json({ success: true, lessons: feed.events.length });
      }
    }

    const calMatch = /^\/cal\/([^/]+)\.ics$/.exec(path);
    if (request.method === "GET" && calMatch && ID_PATTERN.test(calMatch[1])) {
      const row = await env.DB.prepare("SELECT events, updated_at FROM feeds WHERE id = ?").bind(calMatch[1]).first();
      if (!row) return new Response("Agenda niet gevonden", { status: 404 });
      return new Response(toIcs(JSON.parse(row.events || "[]"), new Date(row.updated_at).toISOString()), {
        headers: {
          "Content-Type": "text/calendar; charset=utf-8",
          "Content-Disposition": 'inline; filename="eduarte-rooster.ics"',
          "Cache-Control": "public, max-age=900",
        },
      });
    }

    if (request.method === "GET" && path === "/w/icon.svg") {
      return new Response(WIDGET_ICON, { headers: { "Content-Type": "image/svg+xml", "Cache-Control": "public, max-age=86400" } });
    }

    // Telefoonweergave: /w/:id (lessen van vandaag en morgen) en het webapp-manifest
    const widgetMatch = /^\/w\/([^/]+?)(\/manifest\.webmanifest)?$/.exec(path);
    if (request.method === "GET" && widgetMatch && ID_PATTERN.test(widgetMatch[1])) {
      const id = widgetMatch[1];
      if (widgetMatch[2]) {
        return new Response(widgetManifest(id), { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=86400" } });
      }
      const row = await env.DB.prepare("SELECT events, updated_at FROM feeds WHERE id = ?").bind(id).first();
      if (!row) return new Response("Rooster niet gevonden", { status: 404 });
      return new Response(widgetHtml(id, JSON.parse(row.events || "[]"), row.updated_at), {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
          "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
          "Referrer-Policy": "no-referrer",
          "X-Robots-Tag": "noindex",
        },
      });
    }

    return new Response("Eduarte Tools agenda-server", { status: path === "/" ? 200 : 404 });
  },

  // Dagelijks: agenda-links die 4 maanden niet zijn bijgewerkt verwijderen
  async scheduled(event, env) {
    if (event.cron === "* * * * *") return runDue(env);
    await env.DB.prepare("DELETE FROM feeds WHERE updated_at < ?").bind(Date.now() - 120 * 86400000).run();
    await env.DB.prepare("DELETE FROM feed_creations WHERE created_at < ?").bind(Date.now() - 86400000).run();
  },
};
