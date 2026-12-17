// Public NS gateway for the extension. Never accept arbitrary upstream URLs or headers.
const BASE = "https://gateway.apiportal.ns.nl/reisinformatie-api/api/";
const MINUTE = 60000;
const unavailable = "NS-reisadvies is tijdelijk niet beschikbaar.";
const busy = "Te veel reisaanvragen. Probeer het over een minuut opnieuw.";
const reply = (data, status=200) => Response.json(data, {status, headers:{"Cache-Control":"no-store"}});
const failure = (error,status) => reply({error},status);

async function ns(env,path,params={}) {
  const url = new URL(path, BASE);
  url.search = new URLSearchParams(params);
  const response = await fetch(url, {
    headers:{"Ocp-Apim-Subscription-Key":env.NS_API_KEY, Accept:"application/json"},
    redirect:"manual", signal:AbortSignal.timeout(8000)
  });
  if (!response.ok) throw new Error(String(response.status));
  return response.json();
}

// Only the public station catalogue is reused. Keep individual journeys out of storage.
let directory, expires=0, loading;
async function stations(env) {
  if (directory && Date.now()<expires) return directory;
  if (!loading) loading = ns(env,"v2/stations").then(body=>{
    const names = new Map();
    for (const item of body.payload) {
      const code = item.code, name = item.namen?.lang;
      if (item.land==="NL" && typeof name==="string" && /^[A-Z0-9]{2,8}$/.test(code))
        names.set(code,name);
    }
    if (!names.size) throw new Error("stations");
    directory = [...names].map(([code,name])=>({code,name})).sort((a,b)=>a.name.localeCompare(b,"nl"));
    expires = Date.now()+24*60*MINUTE;
    return directory;
  }).finally(()=>{loading=null});
  return loading;
}

// NS returns alternatives on both sides of the requested time. Do not rely on their order.
export function chooseTrips(trips, deadline, now) {
  const result = [];
  for (const trip of trips) {
    if (!trip.legs?.length || trip.isCancelled || trip.cancelled || trip.possible===false ||
        /CANCEL|IMPOSSIBLE|INVALID|UNPLANNABLE|NOT_POSSIBLE|DISRUPTION/.test(trip.status || "") ||
        trip.legs.some(l=>l.cancelled || l.isCancelled || l.origin?.cancelled || l.destination?.cancelled)) continue;
    const first = trip.legs[0].origin, last = trip.legs.at(-1).destination;
    const planned = Date.parse(first?.plannedDateTime);
    const departure = Date.parse(first?.actualDateTime || first?.plannedDateTime);
    const arrival = Date.parse(last?.actualDateTime || last?.plannedDateTime);
    // Don't advise leaving home later just because a delay has been announced.
    const boardBy = Math.min(planned,departure);
    if (!(boardBy>=now && arrival>departure && arrival<=deadline)) continue;
    const track = String(first.actualTrack || first.plannedTrack || "").slice(0,12);
    const changes = Number.isInteger(trip.transfers) ? trip.transfers : null;
    result.push({boardBy, departure, arrival, track, changes});
  }
  return result.sort((a,b)=>b.boardBy-a.boardBy || a.arrival-b.arrival).slice(0,8);
}

export async function nsRequest(request,env,path) {
  const lookup = path==="/api/ns/stations";
  if (request.method !== (lookup?"GET":"POST")) return failure("Ongeldige aanvraag.",405);
  if (!env.NS_API_KEY) return failure("De NS-koppeling is nog niet actief.",503);
  try {
    let params;
    const now = Date.now();
    if (!lookup) {
      if (request.headers.get("Content-Type")?.split(";")[0]!=="application/json" ||
          Number(request.headers.get("Content-Length"))>512) return failure("Ongeldige aanvraag.",400);
      const raw = await request.text();
      if (raw.length>512) return failure("Ongeldige aanvraag.",400);
      try {params=JSON.parse(raw)} catch {return failure("Ongeldige aanvraag.",400)}
      const {from,to,arriveBy} = params || {};
      if (![from,to].every(v=>typeof v==="string" && /^[A-Z0-9]{2,8}$/.test(v)) || from===to ||
          !Number.isSafeInteger(arriveBy) || arriveBy<now || arriveBy>now+31*86400000)
        return failure("Kies twee verschillende stations en een les binnen 31 dagen.",400);
    }
    const key = request.headers.get("CF-Connecting-IP") || "local";
    if (!(await env.NS_LIMIT.limit({key})).success) return failure(busy,429);
    if ((!lookup || !directory || now>=expires) && !(await env.NS_TOTAL.limit({key:"ns"})).success)
      return failure(busy,429);
    const list = await stations(env);
    if (lookup) return reply({stations:list});
    const {from,to,arriveBy} = params;
    if (![from,to].every(code=>list.some(s=>s.code===code))) return failure("Controleer je stations.",400);
    const data = await ns(env,"v3/trips", {
      fromStation:from, toStation:to, searchForArrival:"true", dateTime:new Date(arriveBy).toISOString()
    });
    if (!Array.isArray(data.trips)) throw new Error("trips");
    return reply({trips:chooseTrips(data.trips,arriveBy,Date.now())});
  } catch (error) {
    // Alleen de statuscode of foutsoort, nooit de sleutel of reisgegevens
    console.error("NS-fout:", error.message);
    if (error.message==="429") return failure(busy,429);
    return failure(unavailable,502);
  }
}
