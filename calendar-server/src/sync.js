// Server-side timetable sync. Only newly authorised server grants are accepted.
import calendar from "../../extension/calendar-feed.js";
import { cleanFeed, mergeEvents, randomId } from "./feed.js";

const HOUR = 3600000;
const utf8 = new TextEncoder();
const encode = data => btoa(String.fromCharCode(...new Uint8Array(data)));
const decode = data => Uint8Array.from(atob(data), c => c.charCodeAt(0));

async function key(env) {
  const raw = decode(env.CALENDAR_KEY);
  if (raw.length !== 32) throw Error("Invalid key");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt","decrypt"]);
}

// Bind ciphertext to its feed and school. The secret key lives outside D1.
export async function seal(env, id, host, token) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const params = {name:"AES-GCM", iv, additionalData:utf8.encode(id + "|" + host)};
  return encode(iv) + "." + encode(await crypto.subtle.encrypt(params, await key(env), utf8.encode(token)));
}

export async function open(env, id, host, value) {
  const [iv, encrypted] = value.split(".");
  const params = {name:"AES-GCM", iv:decode(iv), additionalData:utf8.encode(id + "|" + host)};
  return new TextDecoder().decode(await crypto.subtle.decrypt(params, await key(env), decode(encrypted)));
}

function validHost(env, host) {
  return typeof host === "string" && /^[a-z0-9][a-z0-9-]*-rest\.educus\.nl$/.test(host)
    && (env.EDUARTE_SCHOOLS || "").split(",").map(s=>s.trim()).includes(host);
}

async function exchange(env, grant) {
  const response = await fetch("https://login.educus.nl/oauth2/token", {
    method:"POST", redirect:"error", signal:AbortSignal.timeout(15000),
    body:new URLSearchParams({client_id:env.EDUARTE_CLIENT_ID, ...grant})
  });
  const result = await response.json();
  if (response.status === 400 && result.error === "invalid_grant") return null;
  if (!response.ok || !result.access_token) throw Error("Login unavailable");
  return result;
}

const sql = (env, query, ...args) => env.DB.prepare(query).bind(...args);

export async function serverAction(request, env, id, json) {
  const row = await sql(env, "SELECT status, last_ok, next_run FROM calendar_jobs WHERE feed_id=?", id).first();
  if (request.method === "DELETE") {
    await sql(env,"DELETE FROM calendar_jobs WHERE feed_id=?",id).run();
    return json({success:true});
  }
  if (request.method === "GET") return json({enabled:!!row, ...row});
  if (request.method !== "POST") return json({error:"Ongeldige actie."},405);
  const input = await request.json().catch(()=>null);
  if (!env.CALENDAR_KEY || !env.EDUARTE_CLIENT_ID ||
      !/^https:\/\/[a-p]{32}\.chromiumapp\.org\/calendar$/.test(env.EDUARTE_REDIRECT_URI)) {
    return json({error:"Serversynchronisatie is nog niet ingericht."},503);
  }
  if (input?.action === "sync") {
    if (!row || row.status === "expired") return json({error:"Koppel je account opnieuw."},409);
    const count = await runJob(env,id,true);
    return count == null ? json({error:"Bijwerken lukt nu niet. Probeer het later opnieuw."},409)
      : json({success:true,lessons:count});
  }
  if (!validHost(env,input?.apiHost)) return json({error:"Deze school is nog niet beschikbaar."},400);
  if (input.action === "config") {
    await key(env);
    return json({clientId:env.EDUARTE_CLIENT_ID,redirect:env.EDUARTE_REDIRECT_URI});
  }
  if (input.action !== "connect" || typeof input.code !== "string" || !input.code || input.code.length>4096 ||
      !/^[a-zA-Z0-9_-]{43,128}$/.test(input.verifier)) return json({error:"Ongeldige koppeling."},400);
  const grant = await exchange(env, {grant_type:"authorization_code",code:input.code,
    code_verifier:input.verifier,redirect_uri:env.EDUARTE_REDIRECT_URI});
  if (!grant?.refresh_token) return json({error:"Geen toestemming voor offline bijwerken."},403);
  const encrypted = await seal(env,id,input.apiHost,grant.refresh_token);
  const result = await sql(env,`INSERT INTO calendar_jobs(feed_id,host,secret,next_run,status)
    VALUES(?,?,?,0,'pending') ON CONFLICT(feed_id) DO UPDATE SET host=excluded.host,
    secret=excluded.secret,next_run=0,status='pending',last_ok=NULL,lease=NULL,locked_until=0
    WHERE calendar_jobs.status='expired'`,id,input.apiHost,encrypted).run();
  if (!result.meta.changes) return json({error:"Ontkoppel eerst de bestaande serverkoppeling."},409);
  return json({success:true});
}

// One atomic lease for both cron and manual updates. A disconnect invalidates in-flight work.
export async function runJob(env,id,manual=false) {
  const now=Date.now(), lease=randomId(18);
  const job=await sql(env,`UPDATE calendar_jobs SET lease=?,locked_until=?,last_attempt=?
    WHERE feed_id=? AND secret IS NOT NULL AND locked_until<=?
    AND (next_run<=? OR (?=1 AND last_attempt<=?)) RETURNING host,secret`,
    lease,now+600000,now,id,now,now,Number(manual),now-60000).first();
  if (!job) return;
  const update=(fields,...args)=>sql(env,"UPDATE calendar_jobs SET "+fields+" WHERE feed_id=? AND lease=?",...args,id,lease);
  try {
    if (!validHost(env,job.host)) throw Error("Unknown school");
    const refresh = await open(env,id,job.host,job.secret);
    const grant = await exchange(env,{grant_type:"refresh_token",refresh_token:refresh});
    if (!grant) {
      await update("status='expired',secret=NULL,lease=NULL,locked_until=0").run();
      return;
    }
    if (grant.refresh_token) {
      const sealed=await seal(env,id,job.host,grant.refresh_token);
      if (!(await update("secret=?",sealed).run()).meta.changes) return;
    }
    const row=await sql(env,"SELECT events FROM feeds WHERE id=?",id).first();
    if (!row) return;
    const before=JSON.parse(row.events);
    const call=calendar.apiClient({apiHost:job.host,token:grant.access_token});
    const result=cleanFeed(await calendar.fetchRooster(call,new Set(before.map(e=>e.id))));
    if (!result) throw Error("Invalid schedule");
    const events=mergeEvents(before,result);
    const done=Date.now();
    const [saved]=await env.DB.batch([
      sql(env,`UPDATE feeds SET events=?,updated_at=? WHERE id=?
        AND EXISTS(SELECT 1 FROM calendar_jobs WHERE feed_id=? AND lease=?)`,
        JSON.stringify(events),done,id,id,lease),
      update("status='ok',last_ok=?,next_run=?,lease=NULL,locked_until=0",done,done+2*HOUR)
    ]);
    if (saved.meta.changes) return result.events.length;
  } catch {
    // Never log provider responses or discard a good calendar on temporary errors.
    await update("status='retry',next_run=?,lease=NULL,locked_until=0",Date.now()+900000).run();
  }
}

export async function runDue(env) {
  if (!env.CALENDAR_KEY || !env.EDUARTE_CLIENT_ID) return;
  const now=Date.now();
  const due=await sql(env,`SELECT feed_id FROM calendar_jobs WHERE next_run<=? AND
    locked_until<=? AND secret IS NOT NULL ORDER BY next_run LIMIT 3`,now,now).all();
  await Promise.allSettled(due.results.map(row=>runJob(env,row.feed_id)));
}
