// Opt-in local mirror of visible assignment rows. Never navigate or make network requests.
(() => {
  const teamsOrigins = ["https://teams.microsoft.com", "https://teams.cloud.microsoft"];
  if (window !== window.top) {
    const ancestors = location.ancestorOrigins;
    const origin = ancestors?.length ? ancestors[ancestors.length-1] : document.referrer.split("/").slice(0,3).join("/");
    if (!teamsOrigins.includes(origin)) return;
  } else if (!teamsOrigins.includes(location.origin)) return;

  const configKey="eduarteTeamsImport";
  const months="jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
  const pad=n=>String(n).padStart(2,"0");
  const key=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join("-");
  function dueDate(text,now=new Date()){
    const s=text.toLowerCase().trim();
    if(/^\d{4}-\d\d-\d\dT/.test(text) && Number.isFinite(Date.parse(text)))return key(new Date(text));
    if(/^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)))return s;
    const relative=/\b(vandaag|today|morgen|tomorrow|gisteren|yesterday)\b/.exec(s);
    if(relative){
      const offset=/morgen|tomorrow/.test(relative[1])?1:/gisteren|yesterday/.test(relative[1])?-1:0;
      return key(new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset));
    }
    const match=/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})\b/.exec(s);
    let day,month,year;
    if(match){
      day=Number(match[1]);month=Number(match[2]);year=Number(match[3]);
      if(/^en-US/i.test(document.documentElement.lang) && match[0].includes("/"))[day,month]=[month,day];
    }else{
      const nl=/\b(\d{1,2})\s+([a-z]{3,})\.?,?(?:\s+(\d{4}))?\b/.exec(s);
      const us=/\b([a-z]{3,})\s+(\d{1,2})(?:,?\s+(\d{4}))?\b/.exec(s);
      if(!nl&&!us)return null;
      const name=(nl?nl[2]:us[1]).slice(0,3);
      month=months.indexOf(({mrt:"mar",maa:"mar",mei:"may",okt:"oct"})[name]||name)+1;
      day=Number(nl?nl[1]:us[2]);
      year=Number((nl||us)[3]||now.getFullYear());
      if(!(nl||us)[3] && month < now.getMonth()+1-6)year++;
    }
    const date=new Date(year,month-1,day);
    return date.getDate()===day && date.getMonth()===month-1?key(date):null;
  }
  const visible=node=>node && !node.closest('[hidden],[aria-hidden=true],[inert],[role=log],[contenteditable=true]') &&
    !!node.getClientRects().length && getComputedStyle(node).visibility!=="hidden";
  const label=node=>visible(node)?(node.innerText||"").replace(/\s+/g," ").trim():"";
  // Teams' Assignments app (assignments.edu.cloud.microsoft) groups cards under a date
  // header ("13 Jan 2027 Wednesday") and each card only says "Due at 15:45". So the
  // scan reads text structure, not class names: find each due line, take the largest
  // ancestor holding just that one due line as the card, and date it from the line
  // itself or the nearest date header above it.
  const assignmentsHost=/^assignments\.(edu\.cloud\.microsoft|onenote\.com)$/.test(location.hostname);
  const dueLine=/^(due|inleveren|in te leveren|inleverdatum|uiterlijk|deadline|vervaldatum|verloopt|te laat|late)\b/i;
  const doneTab=/^(completed|voltooid|ingeleverd|afgerond|returned|teruggegeven)\b/i;
  const doneRow=/^(ingeleverd|beoordeeld|teruggegeven|submitted|completed|returned|turned in)\b/i;
  const weekday=/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b|\b(maan|dins|woens|donder|vrij|zater|zon)dag\b/gi;
  const linesOf=node=>(node.innerText||"").split(/\n+/).map(s=>s.trim()).filter(Boolean);
  const ownText=node=>[...node.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join(" ").replace(/\s+/g," ").trim();
  function headerDate(text){
    const s=text.replace(weekday,"").replace(/[,•·]/g," ").replace(/\s+/g," ").trim().toLowerCase();
    if(!/^(\d{1,2}\s+[a-z]{3,}\.?(\s+\d{4})?|[a-z]{3,}\s+\d{1,2}(\s+\d{4})?|today|tomorrow|vandaag|morgen)$/.test(s))return null;
    return dueDate(s);
  }
  function onAssignmentsPage(){
    const selected=[...document.querySelectorAll('[role=tab][aria-selected=true]')].map(label);
    if(selected.some(t=>doneTab.test(t)))return false;
    if(assignmentsHost)return true;
    // On the Teams shell itself only a recognisable assignment page counts, never a chat.
    return [...document.querySelectorAll('h1,h2,[role=heading],[role=tab][aria-selected=true]')]
      .some(h=>/^(?:opdrachten|assignments|upcoming|forthcoming|past due|aankomend|gepland|aanstaand|te laat|komende opdrachten)$/i.test(label(h)));
  }
  function scan(){
    if(!onAssignmentsPage())return [];
    const root=document.querySelector('main,[role=main]')||document.body;
    const headers=[], dues=[];
    for(const node of root.querySelectorAll("*")){
      const own=ownText(node);
      if(!own||own.length>80||!visible(node))continue;
      if(dueLine.test(own))dues.push(node);
      else{
        const next=node.nextElementSibling;
        const date=headerDate(own)||(next&&!next.childElementCount&&headerDate(own+" "+next.textContent));
        if(date)headers.push({node,date});
      }
    }
    // A card ends where its parent would also take in another due line, a date header or the tabs.
    const ownsCard=(parent,row)=>parent!==root &&
      linesOf(parent).filter(l=>dueLine.test(l)).length<=1 &&
      !headers.some(h=>parent.contains(h.node)&&!row.contains(h.node)) &&
      !parent.querySelector('[role=tab],[role=tablist]');
    const result=new Map();
    for(const due of dues){
      let row=due;
      while(row.parentElement && ownsCard(row.parentElement,row))row=row.parentElement;
      const lines=linesOf(row);
      if(lines.length<2||lines.length>15||lines.some(l=>doneRow.test(l)))continue;
      const dueText=ownText(due);
      let date=dueDate(dueText);
      if(!date){
        const above=headers.filter(h=>h.node.compareDocumentPosition(due)&Node.DOCUMENT_POSITION_FOLLOWING&&!row.contains(h.node));
        date=above.at(-1)?.date;
      }
      if(!date)continue;
      const name=lines.find(l=>!dueLine.test(l)&&l.length>1&&!/^[•·]/.test(l));
      if(!name||name.length>180)continue;
      const link=EduarteTeamsLink.parse(row.querySelector('a[href]')?.href);
      const item={name,date};
      if(link)item.teamsUrl=link;
      result.set(link||name+" "+date,item);
    }
    return [...result.values()].sort((a,b)=>a.date.localeCompare(b.date));
  }

  let observer, timer, config, last="";
  async function update(){
    timer=null;
    if(!config || document.hidden)return;
    const items=scan();
    if(!items.length)return;
    const signature=JSON.stringify(items);
    if(last===signature)return;
    const portal=config.portal;
    const saved=await chrome.storage.local.get([configKey,"eduarteTeamsSnapshot"]);
    if(config?.portal!==portal || saved[configKey]?.portal!==portal)return;
    const previous=saved.eduarteTeamsSnapshot?.portal===portal?saved.eduarteTeamsSnapshot.items||[]:[];
    const known=new Set(previous.map(item=>item.name+" "+item.date));
    const added=items.filter(item=>!known.has(item.name+" "+item.date)).length;
    await chrome.storage.local.set({eduarteTeamsSnapshot:{portal,items,updated:Date.now()}});
    // update() only gets here on the first scan of this page or after the list changed.
    confirm(items.length,added);
    last=signature;
  }
  // Small confirmation inside Teams, in a closed shadow root so Teams' styles can't touch it.
  let toast, hideTimer;
  function confirm(total,added){
    const nl=/^nl/i.test(document.documentElement.lang||navigator.language);
    const text=nl
      ? `${total} ${total===1?"opdracht":"opdrachten"} opgeslagen in Eduarte`+(added?` · ${added} nieuw`:"")
      : `${total} ${total===1?"assignment":"assignments"} saved to Eduarte`+(added?` · ${added} new`:"");
    if(!toast){
      const host=document.createElement("div");
      host.style.cssText="position:fixed;z-index:2147483647;right:20px;bottom:20px;pointer-events:none";
      const shadow=host.attachShadow({mode:"closed"});
      shadow.innerHTML=`<style>
        p{margin:0;display:flex;align-items:center;gap:10px;padding:10px 16px 10px 12px;border-radius:14px;
          font:600 13px/1.3 "Segoe UI Variable Text","Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;
          background:#0e3c33;color:#f8fffb;box-shadow:0 8px 24px rgb(0 0 0/.28),0 2px 6px rgb(0 0 0/.18);
          opacity:0;translate:0 8px;transition:opacity .2s cubic-bezier(.16,1,.3,1),translate .2s cubic-bezier(.16,1,.3,1)}
        p.on{opacity:1;translate:0 0}
        svg{flex:none;width:20px;height:20px;padding:3px;box-sizing:border-box;border-radius:50%;background:#c4f1d3;color:#0e3c33}
        @media(prefers-reduced-motion:reduce){p{transition:none}}
      </style><p role="status"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg><span></span></p>`;
      toast=shadow.querySelector("p");
      document.body.append(host);
    }
    toast.querySelector("span").textContent=text;
    requestAnimationFrame(()=>toast.classList.add("on"));
    clearTimeout(hideTimer);
    hideTimer=setTimeout(()=>toast.classList.remove("on"),4500);
  }
  function queue(){
    if(config && !timer && !document.hidden)timer=setTimeout(()=>update().catch(()=>{}),450);
  }
  function setup(value){
    config=value;
    last="";
    observer?.disconnect();
    clearTimeout(timer);
    timer=null;
    if(!value?.portal)return;
    observer=new MutationObserver(queue);
    observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:["hidden","aria-hidden","datetime","aria-selected"]});
    queue();
  }
  chrome.storage.local.get(configKey,s=>setup(s[configKey]));
  chrome.storage.onChanged.addListener((changes,area)=>{
    if(area==="local" && changes[configKey])setup(changes[configKey].newValue);
  });
  document.addEventListener("visibilitychange",queue);
})();