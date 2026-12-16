// One opt-in panel, reused when switching days, dashboard, grid and list views.
(() => {
  const key = "eduarteNsRoute";
  const minute = 60000;
  const zone = "Europe/Amsterdam";
  const clock = new Intl.DateTimeFormat("nl-NL",{timeZone:zone,hour:"2-digit",minute:"2-digit"});
  const en=()=>globalThis.EduarteLocale?.english;
  const weekday = {format:t=>new Intl.DateTimeFormat(en()?"en-GB":"nl-NL",{timeZone:zone,weekday:"long",day:"numeric",month:"short"}).format(t)};
  const zoned = new Intl.DateTimeFormat("sv-SE",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
  // Resolve a Dutch wall time independently of the phone/laptop time zone.
  function lessonTime(date, start) {
    const wall = Date.parse(date+"T00:00Z")+Math.round(start*60)*minute;
    if (!Number.isFinite(wall)) return NaN;
    const local = t=>Date.parse(zoned.format(t).replace(" ","T")+"Z");
    let time = wall;
    for (let i=0;i<2;i++) time+=wall-local(time);
    return local(time)===wall ? time : NaN;
  }

  const host=document.createElement("div");
  host.id="et-travel";
  const root=host.attachShadow({mode:"open"});
  root.innerHTML=`<style>
    :host{display:block;width:100%;min-width:0;max-width:1180px;margin:10px auto;container-type:inline-size;color:var(--et-ink,CanvasText);font:14px/1.45 var(--ui,system-ui);font-variant-numeric:tabular-nums}
    [hidden]{display:none!important}*{box-sizing:border-box}
    .bar,.actions,.intro,button{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    .bar{justify-content:space-between;gap:6px 12px}
    .bar:has(.intro:empty){justify-content:flex-start}
    .intro{flex:1 1 270px;gap:2px 12px;text-wrap:pretty}.intro small{flex-basis:100%}.intro:empty{display:none}
    strong{font:650 16px/1.35 var(--ui,system-ui);letter-spacing:-.02em}
    small,p{color:color-mix(in srgb,var(--et-ink,CanvasText) 77%,var(--et-page,Canvas));font-size:13px;margin:0}
    p{margin:12px 0;max-width:70ch}a{color:inherit;text-underline-offset:3px}
    button,input{font:inherit;color:inherit;border:0}
    button{background:var(--et-tonal,ButtonFace);color:var(--et-action,ButtonText);cursor:pointer;font-size:13px;font-weight:600;min-height:36px;padding:8px 14px;border-radius:22px}
    button:hover{background:var(--et-high,ButtonFace)}
    button:active{border-radius:11px}
    button:disabled{opacity:.65;cursor:default}
    button[type=submit]{background:var(--et-action,Highlight);color:var(--et-action-ink,HighlightText)}
    :focus-visible{outline:2px solid var(--et-action,Highlight);outline-offset:3px}
    .manual{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;margin:8px 0}
    .manual label,.live{display:flex;align-items:center;gap:8px}
    .manual input{width:auto;padding:7px 10px}
    .manual a{color:var(--et-action);font-weight:620;min-height:36px;display:inline-flex;align-items:center}
    .live{margin-top:12px}.live input{width:18px;height:18px;accent-color:var(--et-action)}
    form{margin-top:10px;background:var(--et-paper,Canvas);padding:16px 18px;border-radius:16px}
    .fields{display:grid;grid-template-columns:repeat(2,minmax(0,1.35fr)) repeat(2,minmax(0,1fr));gap:12px}
    label{display:grid;align-content:end;gap:5px;font-weight:550;font-size:13px}
    input{padding:10px 12px;width:100%;min-width:0;background:var(--et-high,ButtonFace);border-radius:10px;font-size:15px;caret-color:var(--et-action)}
    .remove{margin-left:auto;background:none;color:inherit}
    .error{color:var(--warn,currentColor);margin:8px 0}
    @container(max-width:770px){.fields{grid-template-columns:repeat(2,minmax(0,1fr))}}
    @container(max-width:420px){form{padding:14px}.fields label:nth-child(-n+2){grid-column:1/-1}.remove{margin-left:0}.intro{flex-basis:100%}}
    @media(prefers-reduced-motion:no-preference){:host-context(.et-motion) button{transition:background .16s,border-radius .18s}
      :host-context(.et-motion) form{animation:reveal .18s ease-out}@keyframes reveal{from{opacity:.4;transform:translateY(-4px)}}}
  </style>
  <div class="bar">
    <div class="intro" role="status"></div>
    <div class="actions">
      <button type="button" class="edit" aria-expanded="false" aria-controls="route">
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="2" width="16" height="17" rx="4"/><path d="M4 11h16M12 3v8M8 19l-3 3m11-3 3 3M8 15h.2M16 15h.2"/></svg>
        <span>NS-reis instellen</span>
      </button>
      <button type="button" class="retry" hidden>Ververs</button>
    </div>
  </div>
  <div class="manual" hidden>
    <a target="_blank" rel="noreferrer">Plan bij NS</a>
    <label>Vertrek trein<input type="time" required></label>
    <strong role="status"></strong>
  </div>
  <form id="route" hidden>
    <div class="fields">
      <label>Vertrekstation<input name="from" maxlength="80" list="stations" required autocomplete="off" placeholder="Zoek station"></label>
      <label>Aankomststation<input name="to" maxlength="80" list="stations" required autocomplete="off" placeholder="Zoek station"></label>
      <label>Naar station (min)<input type="number" name="before" min="0" max="240" required value="10" inputmode="numeric"></label>
      <label>Naar school (min)<input type="number" name="after" min="0" max="240" required value="10" inputmode="numeric"></label>
    </div>
    <datalist id="stations"></datalist>
    <label class="live" hidden><input type="checkbox" name="live">Automatisch NS-advies via Eduarte Tools</label>
    <p class="notice">Gebruik de volledige stationsnamen. Tel overstap- en looptijd mee. Alleen als je op ‘Plan bij NS’ klikt, gaan je stations en aankomsttijd naar NS.</p>
    <p class="error" role="alert" hidden></p>
    <div class="actions"><button type="submit">Reis opslaan</button><button type="button" class="cancel">Annuleren</button><button type="button" class="remove" hidden>Route wissen</button></div>
  </form>`;

  globalThis.EduarteLocale?.bind(root,".edit span,.retry,.intro strong,.intro small,.manual a,.manual label,.manual strong,form label,form input,form p,form button");
  const q = selector=>root.querySelector(selector);
  const form=q("form"), fields=form.elements, edit=q(".edit"), retry=q(".retry"), intro=q(".intro");
  const manual=q(".manual"), train=q(".manual input"), notice=q(".notice"), originalNotice=notice.textContent;
  let days=[], stations, route, version=0, lastKey="", checked=0, leaveAt=0;
  function planner(start,deadline,warning=""){
    const params=new URLSearchParams({
      vertrek:route.fromName, vertrektype:"treinstation", aankomst:route.toName, aankomsttype:"treinstation",
      type:"aankomst", tijd:zoned.format(deadline).replace(" ","T"),
      firstMileModality:"PUBLIC_TRANSPORT",lastMileModality:"PUBLIC_TRANSPORT"
    });
    const url="https://www.ns.nl/reisplanner/#/?"+params.toString().replaceAll("+","%20");
    if(q(".manual a").href!==url)train.value="";
    q(".manual a").href=url;
    manual.hidden=false;
    const message=q(".manual strong");
    train.oninput=()=>{
      if(!train.value){message.textContent="";return}
      const departure=lessonTime(zoned.format(deadline).slice(0,10), train.valueAsNumber/3600000);
      const leave=departure-route.before*minute;
      message.textContent=!(departure<deadline)?"Kies een trein vóór de aankomsttijd.":
        leave<Date.now()?"Deze vertrektijd is voorbij.":"Vertrek thuis om "+clock.format(leave)+
        (weekday.format(leave)!==weekday.format(start)?" · "+weekday.format(leave):"");
    };
    train.oninput();
    show("Uiterlijk "+clock.format(deadline)+" in "+route.toName,
      [weekday.format(deadline),(en()?"From ":"Vanaf ")+route.fromName,(en()?"First lesson ":"Eerste les ")+clock.format(start),warning].filter(Boolean).join(" · "));
  }
  function show(title, info) {
    intro.replaceChildren();
    for(const [tag,value] of [["strong",title],["small",info]]){
      if(!value)continue;
      const element=document.createElement(tag);
      element.textContent=value;
      intro.append(element);
    }
  }
  async function ask(message){
    let data;
    try{data=await chrome.runtime.sendMessage(message)}catch{}
    if(!data || data.error)throw new Error(data?.error || "Vernieuw Eduarte en probeer het opnieuw.");
    return data;
  }
  async function refresh(force=false){
    if (!host.isConnected || host.closest("[hidden]") || document.hidden) return;
    if(!route){manual.hidden=true;train.value="";show();return}
    const now=Date.now();
    const starts=days.map(day=>{
      const times=day.lessons.filter(l=>!l.cancelled && Number.isFinite(l.start)).map(l=>l.start);
      return times.length && day.date ? lessonTime(day.date,Math.min(...times)) : NaN;
    }).filter(Number.isFinite).sort((a,b)=>a-b);
    const start=starts.find(t=>t>now);
    const deadline=start-route.after*minute;
    const reason = !starts.length ? "Geen eerste les om een reis voor te plannen." :
      !start ? "De eerste les is al begonnen." :
      deadline<=now ? "De aankomsttijd op het station is al voorbij." :
      route.live && deadline-now>31*86400000 ? "Reisadvies kan vanaf 31 dagen voor vertrek." : "";
    const signature=JSON.stringify([route,start,reason]);
    if(!force && lastKey===signature && now-checked<5*minute && (!leaveAt || now<leaveAt)){
      if(!manual.hidden)train.oninput();
      return;
    }
    const id=++version;
    lastKey=signature;
    checked=now;
    retry.hidden=true;
    leaveAt=0;
    manual.hidden=true;
    if(reason){show(null,reason);return}
    if(!route.live){planner(start,deadline);return}
    show(null,"NS-reisadvies ophalen…");
    try{
      const data=await ask({type:"NS_TRIP",from:route.from,to:route.to,arriveBy:deadline});
      if(id!==version)return;
      const trip=data.trips.find(t=>t.boardBy-route.before*minute>=Date.now() && t.arrival<=deadline);
      if(!trip){planner(start,deadline,"Geen passende reis gevonden.");return}
      const leave=trip.boardBy-route.before*minute;
      leaveAt=leave;
      const change=trip.changes==null ? "" : trip.changes===0 ?(en()?"Direct":"Rechtstreeks") : trip.changes+(en()?" change(s)":"× overstappen");
      const train=clock.format(trip.boardBy)+(trip.track?(en()?" platform ":" spoor ")+trip.track:"")+
        (trip.departure>trip.boardBy?(en()?" (expected ":" (verwacht ")+clock.format(trip.departure)+")":"");
      show("Vertrek thuis om "+clock.format(leave), [
        weekday.format(leave),route.fromName+" "+train+" → "+route.toName+" "+clock.format(trip.arrival),
        change,(en()?"First lesson\u00a0":"Eerste les\u00a0")+clock.format(start)
      ].filter(Boolean).join(" · "));
    }catch(error){if(id===version)planner(start,deadline,error.message)}
    finally{if(id===version)retry.hidden=false}
  }
  retry.onclick=()=>refresh(true);
  function close(){
    form.hidden=true;
    edit.setAttribute("aria-expanded","false");
    edit.focus();
  }
  function error(message){
    q(".error").textContent=message;
    q(".error").hidden=!message;
  }
  edit.onclick=async()=>{
    if(!form.hidden){close();return}
    edit.setAttribute("aria-expanded","true");
    form.hidden=false;
    form.reset();
    q(".remove").hidden=!route;
    if(route){
      fields.from.value=route.fromName;
      fields.to.value=route.toName;
      fields.before.value=route.before;
      fields.after.value=route.after;
    }
    error("");
    fields.from.focus();
    fields.live.checked=!!route?.live;
    fields.live.onchange=()=>{
      notice.textContent=fields.live.checked ? "Bij het bekijken van je rooster stuurt Eduarte Tools je stations en gewenste aankomsttijd via de agendaserver naar NS." : originalNotice;
    };
    fields.live.onchange();
    if(stations)return;
    try{
      const data=await ask({type:"NS_STATIONS"});
      if(!data.stations?.length) throw new Error("Geen stations gevonden.");
      stations=data.stations;
      q("datalist").replaceChildren(...stations.map(s=>new Option(s.name,s.name)));
      q(".live").hidden=false;
    }catch{
      // The public journey planner works even without a configured server key.
      q(".live").hidden=!route?.live;
    }
  };
  function apply(value){
    route=value;
    lastKey="";
    version++;
    edit.querySelector("span").textContent=route?"NS-reis wijzigen":"NS-reis instellen";
    retry.hidden=true;
    refresh();
  }
  async function save(value){
    try{
      await chrome.storage.local.set({[key]:value});
      if(JSON.stringify(route)!==JSON.stringify(value))apply(value);
      close();
    }catch{error("Opslaan mislukt. Probeer het opnieuw.")}
  }
  q(".cancel").onclick=close;
  q(".remove").onclick=()=>save(null);
  form.onkeydown=e=>{if(e.key==="Escape")close()};
  form.onsubmit=e=>{
    e.preventDefault();
    const fromName=fields.from.value.trim(), toName=fields.to.value.trim();
    if(!fromName || !toName || fromName.toLowerCase()===toName.toLowerCase()){
      error("Kies twee verschillende stations.");
      return;
    }
    if(!fields.live.checked){save({fromName,toName,live:false,before:fields.before.valueAsNumber,after:fields.after.valueAsNumber});return}
    if(!stations){error("Zet automatisch reisadvies uit om de NS Reisplanner te gebruiken.");return}
    const match=field=>stations.find(s=>s.name.toLowerCase()===field.value.trim().toLowerCase());
    const from=match(fields.from), to=match(fields.to);
    if(!from || !to || from.code===to.code){
      error("Kies twee verschillende stations uit de lijst.");
      (!from ? fields.from : fields.to).focus();
      return;
    }
    save({live:true,from:from.code, to:to.code, fromName:from.name, toName:to.name,
      before:fields.before.valueAsNumber,after:fields.after.valueAsNumber});
  };
  let started=false;
  function mount(parent, entries, before=null){
    days=entries;
    if(host.parentNode!==parent || host.nextSibling!==before)parent.insertBefore(host,before);
    if(!started){
      started=true;
      chrome.storage.local.get(key,data=>apply(data[key]));
      chrome.storage.onChanged.addListener((changes,area)=>{
        if(area==="local" && changes[key] && JSON.stringify(route)!==JSON.stringify(changes[key].newValue))
          apply(changes[key].newValue);
      });
      setInterval(()=>refresh(),minute);
      document.addEventListener("visibilitychange",()=>refresh(true));
    }else refresh();
  }
  globalThis.EduarteTravel={mount,refresh,detach:()=>host.remove()};
})();
