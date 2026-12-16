// A second view over Eduarte's own agenda. The original grid stays mounted.
(() => {
  const api = globalThis.EduarteAgenda;
  if (!api) return;
  if (!/^\/agenda/i.test(location.pathname)) return;
  const modeKey = "eduartetools.agenda.mode";
  let active, weekKey, previous, host, mode;
  try { mode = sessionStorage.getItem(modeKey); } catch { /* Per-page fallback. */ }
  function setMode(next) {
    mode = next;
    try { sessionStorage.setItem(modeKey, next); } catch { /* Storage unavailable. */ }
  }
  // Eduarte reloads the document on some portals and only replaces the week on others.
  document.addEventListener("click", event => {
    const tab = event.target.closest?.(".agenda-filter .popover-tabs li");
    if (!tab || !/^(?:werkweek|week|work week)$/i.test(tab.textContent.trim())) return;
    setMode("grid");
    schedule();
  }, true);
  let grid;
  const names = {ma:'Maandag',di:'Dinsdag',wo:'Woensdag',do:'Donderdag',vr:'Vrijdag',za:'Zaterdag',zo:'Zondag'};
  const months = ['januari','februari','maart','april','mei','juni','juli','augustus','september','oktober','november','december'];
  const duration = minutes => [Math.floor(minutes/60) ? Math.floor(minutes/60)+'u' : '', minutes%60 ? minutes%60+' min' : ''].filter(Boolean).join(' ') || '0 min';
  function groupByDay(lessons) {
    return [...new Set(lessons.map(l=>l.date))].map(date=>({date, lessons:lessons.filter(l=>l.date===date)}));
  }
  function draw(force = false) {
    const agenda = document.querySelector('.agenda');
    const days = [...(agenda?.querySelectorAll('.agenda--day') || [])];
    if (!days.length || !document.documentElement.classList.contains('et-compact-agenda')) {
      weekKey=null;
      host?.remove();
      previous = null;
      const title=document.querySelector('[data-et-list-day]');
      if(title && !days.length && document.documentElement.classList.contains('et-compact-agenda')){
        const week=api.getWeekLessons(document);
        globalThis.EduarteTravel?.mount(title.parentElement,groupByDay(week.lessons),title);
      }else globalThis.EduarteTravel?.detach();
      return;
    }
    grid = mode === "grid" || (!mode && days.length > 1);
    const start = api.parseHour(agenda.querySelector('.agenda--time li')?.textContent);
    const data = days.map(day => {
      const label = day.querySelector('.lead')?.textContent.trim() || '';
      const [dow,num,month] = label.toLowerCase().split(/\s+/);
      const lessons = [...day.querySelectorAll('li.agenda--course,li.agenda--appointment,li.agenda--bpv')].map(node => {
        const lesson = api.lessonFromElement(node,start,'');
        if (node.dataset.etTop === '0') {
          lesson.start = start;
          lesson.end = start + Number(node.dataset.etHeight)/108;
        }
        return {...lesson,node,live:node.classList.contains('et-now'),title:lesson.title || node.innerText.trim() || 'Afspraak'};
      }).sort((a,b)=>a.start-b.start);
      return {label,dow,num,month,today:day.classList.contains('is-today'),lessons,
        minutes:lessons.reduce((sum,l)=>sum+Math.max(0,Math.round((l.end-l.start)*60)),0)};
    });
    const key = data.map(d=>d.label).join('|');
    const signature = JSON.stringify([grid,data],(k,v)=>k==='node'?undefined:v);
    if (!force && previous===signature && host?.nextElementSibling===agenda) return;
    if (weekKey!==key) {
      active = Math.max(0,data.findIndex(d=>d.today));
      weekKey=key;
    }
    previous=signature;
    if (!host?.isConnected || host.nextElementSibling!==agenda) {
      host?.remove();
      host=document.createElement('div');
      host.id='et-planner';
      host.attachShadow({mode:'open'});
      globalThis.EduarteLocale?.bind(host.shadowRoot,"h2,h3,.modes,.modes button,.strip button,.strip span,.other span,.other b,.caption span,.timeline p,.row,.length,.pause,.eyebrow,.bars span,.summary strong");
      agenda.before(host);
    }
    const root=host.shadowRoot;
    const focused=root.activeElement?.dataset.key;
    root.replaceChildren();
    const make=(parent,tag,cls,text)=>{
      const el=document.createElement(tag);
      if(cls)el.className=cls;
      if(text!=null)el.textContent=text;
      parent.append(el);
      return el;
    };
    make(root,'style','',CSS_TEXT);
    const button=(parent,cls,label,id,action)=>{
      const b=make(parent,'button',cls,label);
      b.type='button'; b.dataset.key=id; b.onclick=action;
      return b;
    };
    const current=data[active];
    const main=make(root,'section','planner');
    const top=make(main,'header');
    const month=months.find(m=>current.month && m.startsWith(current.month.slice(0,3))) || current.month || '';
    const heading=make(top,'div','heading');
    const first=data[0], last=data.at(-1);
    const range=first.num && last.num ? [
      first.num, first.month===last.month ? '' : first.month, '–', last.num, last.month
    ].filter(Boolean).join(' ') : '';
    const period=data.length===5 ? 'Werkweek' : 'Week';
    const date=current.num ? (names[current.dow?.slice(0,2)]||current.dow)+' '+current.num+' '+month : current.label;
    const isoDate=api.parseDayLabel(current.label);
    const dayLabel=globalThis.EduarteLocale?.english && isoDate ? new Date(isoDate+"T12:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"}) : date;
    make(heading,'h2','',grid ? period : dayLabel);
    if(grid) make(heading,'span','range',globalThis.EduarteLocale?.english?range.replace(/mrt|mei|okt/gi,m=>({mrt:'Mar',mei:'May',okt:'Oct'})[m.toLowerCase()]):range);
    const modes=make(top,'div','modes');
    modes.setAttribute('role','group');
    modes.setAttribute('aria-label','Indeling van het rooster');
    for(const [i,name] of ['Dag','Raster'].entries()){
      const b=button(modes,'',name,'mode'+i,()=>{setMode(i?'grid':'day');draw(true)});
      b.setAttribute('aria-pressed',String(grid===!!i));
    }
    host.toggleAttribute('data-day',!grid);
    host.dataset.days=String(data.length);
    host.setAttribute('aria-label',period+' '+range);
    if (!grid) {
      const strip=make(main,'div','strip');
      const select=i=>{active=i;draw(true)};
      data.forEach((day,i)=>{
        const b=button(strip,'',null,'day'+i,()=>select(i));
        b.setAttribute('aria-pressed',String(active===i));
        b.setAttribute('aria-label',day.label+(day.today?', vandaag':''));
        make(b,'b','',day.num||'–');
        make(b,'span','',day.today?'Vandaag':names[day.dow?.slice(0,2)]||day.dow);
        const dots=make(b,'div','dots');
        day.lessons.slice(0,6).forEach(()=>make(dots,'i'));
      });
      const body=make(main,'div','body'), timeline=make(body,'div','timeline');
      const caption=make(timeline,'div','caption');
      make(caption,'h3','','Programma');
      make(caption,'span','',current.lessons.length+' '+(current.lessons.length===1?'les':'lessen'));
      if (!current.lessons.length) make(timeline,'p','','Geen lessen op deze dag.');
      current.lessons.forEach((l,i)=>{
        const last=current.lessons[i-1];
        const gap=last && l.start!=null && last.end!=null ? Math.round((l.start-last.end)*60):0;
        if(gap>=10)make(timeline,'div','pause',duration(gap)+' pauze');
        const row=button(timeline,'row'+(l.live?' live':''),null,'lesson'+i,()=>{
          // Open Eduarte's lesson handler without switching the selected view.
          const day=agenda.querySelectorAll('.agenda--day')[active];
          if(!day)return;
          const target=day.querySelectorAll('li.agenda--course,li.agenda--appointment,li.agenda--bpv');
          const node=[...target].find(n=>n===l.node)||[...target].find(n=>n.title===l.node.title);
          if(!node)return;
          (node.querySelector('div')||node).click();
        });
        row.title='Bekijk lesdetails';
        const clock=make(row,'span','clock',l.start==null?'–':api.formatTime(l.start));
        make(clock,'small','',l.end==null?'':api.formatTime(l.end));
        const marker=make(row,'i','marker');
        marker.style.setProperty('--subject',api.courseColor(l.title));
        const text=make(row,'span','lesson');
        make(text,'strong','',l.title);
        make(text,'small','',[l.location,l.participants].filter(Boolean).join('  ·  '));
        make(row,'span','length',l.live?'Nu bezig':l.end!=null&&l.start!=null?duration(Math.round((l.end-l.start)*60)):'');
        make(row,'span','arrow','↗');
      });
      const aside=make(body,'aside');
      const summary=make(aside,'section','summary');
      make(summary,'div','eyebrow','Lestijd deze week');
      make(summary,'strong','',duration(data.reduce((a,d)=>a+d.minutes,0)));
      const bars=make(summary,'div','bars');
      const max=Math.max(1,...data.map(d=>d.minutes));
      data.forEach((d,i)=>{
        const b=button(bars,i===active?'chosen':'',null,'bar'+i,()=>select(i));
        b.title=d.label+' · '+duration(d.minutes);
        b.setAttribute('aria-label',b.title);
        make(b,'i').style.height=Math.max(3,78*d.minutes/max)+'px';
        make(b,'span','',d.dow?.slice(0,2));
      });
      make(aside,'h3','','Andere dagen');
      data.forEach((d,i)=>{
        if(i===active)return;
        const b=button(aside,'other',null,'other'+i,()=>{select(i);root.querySelector('[data-key="day'+i+'"]').focus()});
        make(b,'b','',names[d.dow?.slice(0,2)]||d.dow);
        make(b,'span','',d.lessons.length?duration(d.minutes):'Vrij');
        make(b,'span','arrow','›');
      });
    }
    const travelDays=(grid?data:[current]).map(day=>({date:api.parseDayLabel(day.label), lessons:day.lessons}));
    globalThis.EduarteTravel?.mount(grid?main:main.querySelector('.timeline'), travelDays,
      grid?null:main.querySelector('.caption'));
    if(focused)root.querySelector('[data-key="'+focused+'"]')?.focus({preventScroll:true});
  }
  const CSS_TEXT = `:host {
  --ink:var(--et-ink,CanvasText); --paper:var(--et-paper,Canvas);
  --muted:color-mix(in srgb,var(--ink) 70%,var(--paper));
  --rule:color-mix(in srgb,var(--ink) 14%,var(--paper));
  --pine:var(--et-pine,#292552); --mint:var(--et-mint,#d7d0ff);
  color:var(--ink); font:14px/1.45 Inter,system-ui,sans-serif;
  container-type:inline-size;
}
*{box-sizing:border-box}
.planner{max-width:1180px;margin:0 auto;padding:10px 12px 40px}
button{color:inherit;font:inherit;cursor:pointer;background:none;border:0;padding:0;transition:background .17s,color .17s}
button:focus-visible{outline:3px solid #599bac;outline-offset:3px}
header,.caption,.other,.modes,.strip,.strip button,.dots,.bars{display:flex;align-items:center}
header,.caption{justify-content:space-between;gap:14px}
h2,h3{margin:0}
h2{font:720 clamp(30px,4.2cqw,46px)/1.12 var(--display,system-ui);letter-spacing:-.04em}
h3{font-size:19px;letter-spacing:-.035em;font-weight:650}
.modes{border:1px solid var(--rule);border-radius:40px;padding:4px;background:var(--paper)}
.modes button{padding:7px 20px;border-radius:32px;font-size:13px;font-weight:600}
.modes button[aria-pressed=true]{background:var(--pine);color:var(--mint)}
.strip{gap:9px;margin:28px 0 36px;overflow-x:auto;padding:4px}
.strip button{flex:1 0 112px;flex-wrap:wrap;justify-content:center;gap:6px 10px;padding:14px 8px;border-radius:15px;background:var(--paper);border:1px solid var(--rule);font-size:13px;font-weight:520}
.strip b{font:normal 28px/1.2 Georgia,serif}
.strip button[aria-pressed=true]{background:var(--mint);color:var(--pine);border-color:transparent}
.dots{width:100%;height:5px;justify-content:center;gap:4px}
.dots i{width:5px;height:5px;background:currentColor;opacity:.5;border-radius:50%}
.body{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(265px,1fr);gap:5cqw}
.caption{padding-bottom:18px;border-bottom:1px solid var(--rule)}
.caption span,.length,.other span,small,.pause{color:var(--muted);font-size:13px}
.row{width:100%;display:grid;grid-template-columns:58px 12px minmax(0,1fr) auto 22px;gap:20px;align-items:center;padding:24px 10px 24px 0;text-align:left;border-bottom:1px solid var(--rule);font-variant-numeric:tabular-nums}
.clock{font-size:16px;font-weight:650}
small{display:block;font-weight:450;margin-top:3px}
.lesson{overflow-wrap:anywhere}
.lesson strong{font-size:20px;letter-spacing:-.03em}
.marker{background:var(--subject);width:10px;height:10px;border-radius:50%;box-shadow:0 0 0 5px color-mix(in srgb,var(--subject) 15%,transparent)}
.arrow{font-size:20px;color:var(--muted)}
.live .length{background:var(--mint);color:var(--pine);font-weight:650;border-radius:30px;padding:4px 10px}
.pause{margin:10px 0;padding:9px 16px 9px 110px;border-radius:8px;background:repeating-linear-gradient(125deg,transparent 0 6px,color-mix(in srgb,var(--ink) 5%,transparent) 6px 7px)}
.summary{background:var(--pine);color:#f4faf2;padding:24px 26px;border-radius:22px;margin-bottom:28px}
.eyebrow{font-weight:500;color:#d2e8de}
.summary strong{display:block;font:normal 42px/1.3 Georgia,serif;letter-spacing:-.04em}
.bars{gap:10px;margin-top:16px;align-items:flex-end}
.bars button{flex:1;padding-top:6px;color:#d4e4de;font-size:12px;text-transform:capitalize}
.bars i{display:block;border-radius:6px;background:#41736b;margin-bottom:7px}
.bars .chosen i,.bars button:hover i{background:var(--mint)}
.other{width:100%;text-align:left;gap:14px;padding:12px 0;border-bottom:1px solid var(--rule)}
.other b{margin-right:auto;font-weight:550}
aside h3{margin-bottom:5px}
.row:hover,.other:hover,.strip button[aria-pressed=false]:hover,.modes button[aria-pressed=false]:hover{background:color-mix(in srgb,var(--ink) 6%,transparent)}
@container(max-width:740px){
.body{grid-template-columns:1fr;gap:28px}
.strip{margin:16px 0 22px;gap:5px}
.strip button{flex:1 0 52px;flex-direction:column;padding:10px 3px;font-size:11px}
.strip button span{max-width:3ch;overflow:hidden;white-space:nowrap}
header{flex-wrap:wrap}
.planner{padding-inline:4px}
.row{grid-template-columns:46px 8px minmax(0,1fr) auto;gap:12px;padding:18px 2px}
.row .arrow{display:none}
.lesson strong{font-size:16px}
.pause{padding-left:80px}
}

.planner{max-width:1220px;padding-top:12px}
h2{font:720 clamp(30px,4.2cqw,46px)/1.12 var(--display,system-ui);letter-spacing:-.04em}
.modes{border:none;background:none;gap:3px;padding:0}
.modes button{background:var(--paper);border-radius:6px 20px 20px 6px;padding:10px 18px}
.modes button:first-child{border-radius:20px 6px 6px 20px}
.modes button[aria-pressed=true]{background:var(--mint);color:var(--pine);border-radius:20px}
.strip{margin:18px 0 24px;gap:5px;padding:3px 0}
.strip button{border:0;border-radius:8px;padding:12px 6px;gap:6px 9px}
.strip button:first-child{border-radius:24px 8px 8px 24px}
.strip button:last-child{border-radius:8px 24px 24px 8px}
.strip button[aria-pressed=true]{border-radius:24px}
.strip button:focus-visible{outline-offset:-3px}
.strip b{font:650 22px/1.2 system-ui}
.summary strong{font:600 32px/1.25 system-ui;letter-spacing:-.04em}
.row{padding-block:18px}
.lesson strong{font-weight:600;font-size:17px}
@container(max-width:740px){.strip button{padding:9px 3px}.strip button span{max-width:4ch}.strip b{font-size:18px}.modes button{padding:8px 12px}}

.summary{border-radius:30px 30px 30px 10px}.planner{font-family:var(--ui,system-ui)}.modes button{min-height:42px}
.bars i{background:#ffffff40;border-radius:12px 12px 4px 4px;transform-origin:bottom}
.bars button{color:#eeeaff}
.row{border-radius:0;background:transparent;padding:18px 0;margin:0;border-bottom:1px solid var(--rule)}
.strip button,.modes button,.row{transition:background .18s,border-radius .18s,transform .16s}
.row:hover{transform:translateX(3px)}
@keyframes rise{from{transform:scaleY(.04)}}
@media(prefers-reduced-motion:no-preference){:host-context(.et-motion) .bars i{animation:rise .2s ease-out}}
@media(prefers-reduced-motion:reduce){button,.row,.strip button,.modes button{transition:none;transform:none!important}}
@media(prefers-reduced-motion:no-preference){
  :host-context(.et-motion) .strip button[aria-pressed=true],
  :host-context(.et-motion) .modes button[aria-pressed=true]{animation:et-planner-choice .19s cubic-bezier(.2,.8,.2,1.16)}
  :host-context(.et-motion) .timeline{animation:et-program .18s cubic-bezier(.2,0,0,1)}
  @keyframes et-planner-choice{from{transform:scale(.94);border-radius:10px}}
  @keyframes et-program{from{opacity:.55;transform:translateY(6px)}}
}
.heading{display:flex;align-items:baseline;gap:8px 14px;flex-wrap:wrap}
.heading h2{font-size:clamp(24px,3.2cqw,35px);font-weight:680;letter-spacing:-.04em}
.range{color:var(--muted);font-size:15px;font-weight:510;font-variant-numeric:tabular-nums}
:host(:not([data-day])) .planner{max-width:none;padding:10px 0 16px}
.modes button{min-height:36px;font-size:13px;padding:8px 16px}
.strip button{flex:1 1 0;min-width:0}
@container(max-width:850px){
  .strip button{flex-flow:column;gap:3px;padding:8px 2px}
  .strip button span{font-size:12px}
}
@container(max-width:610px){
  header{align-items:center;gap:10px}
  .heading{display:grid;gap:2px}
  .range{font-size:13px}
  .modes button{min-height:34px;padding:7px 12px}
  .strip button span{max-width:3ch}
  .strip .dots{display:none}
}
:host-context(html:not(.et-motion)) button{transition:none!important;transform:none!important}

`;
  let queued=false;
  const schedule=()=>{if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;draw()})}};
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,characterData:true});
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  setInterval(schedule,60000);
  draw();
  schedule();
})();


