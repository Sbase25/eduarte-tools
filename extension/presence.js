// Read the current Eduarte page only. Nothing here submits or edits attendance.
(() => {
  if(!/^\/(?:presentie|absentie)(?:\/|$)/.test(location.pathname))return;
  const root=document.documentElement;
  const clean = s => (s||'').replace(/\s+/g,' ').trim();
  const text = el => clean(el?.textContent);
  const el = (tag, cls, label)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(label!=null)node.textContent=label;
    return node;
  };
  const labels=['Aanwezig','Geoorloofd afwezig','Ongeoorloofd afwezig','Niet geregistreerd'];
  const names={ma:'Maandag',di:'Dinsdag',wo:'Woensdag',do:'Donderdag',vr:'Vrijdag',za:'Zaterdag',zo:'Zondag'};
  const host=el('section','',null);
  host.id='et-presence';
  host.setAttribute('aria-label','Aanwezigheid per les');
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML = `<style>
:host{display:block;width:100%;min-width:0;container:attendance / inline-size;color:var(--et-ink);font:15px/1.45 var(--ui)}
*{box-sizing:border-box}
[hidden]{display:none!important}
main{width:100%;max-width:1180px;margin:0 auto;padding:10px 0 42px;font-variant-numeric:tabular-nums}
header{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
h2,h3,h4{margin:0;color:inherit;font-family:var(--display);line-height:1.2}
h2{font-size:clamp(22px,2.7cqw,34px);font-weight:690;letter-spacing:-.043em}
h3{font-size:22px;letter-spacing:-.035em;font-weight:670}
h4{font-size:16px;letter-spacing:-.015em;font-weight:620;padding:22px 4px;color:var(--faded)}
button,summary{cursor:pointer;font:inherit;color:inherit;border:0;background:none;text-align:left}
button:focus-visible,summary:focus-visible{outline:3px solid var(--et-action);outline-offset:3px}
.segments{display:flex;gap:4px}
.segments button,#reset{background:var(--et-high);font-size:14px;font-weight:610;padding:10px 18px;border-radius:22px 6px 6px 22px}
.segments button:last-child{border-radius:6px 22px 22px 6px}
.segments button[aria-pressed=true],#reset{border-radius:24px;color:var(--et-action-ink);background:var(--et-action)}
.summary{display:grid;grid-template-columns:1.03fr 1fr;gap:5px;margin:24px 0 36px}
.metric{font-weight:580;background:var(--et-paper);border-radius:7px;display:grid;grid-template-columns:34px minmax(0,1fr) auto 52px 72px;gap:9px;align-items:center;padding:15px 20px;min-height:70px;position:relative}
.metric:nth-child(2){border-top-right-radius:30px}
.metric:last-child{border-bottom-right-radius:30px}
.metric b{font:680 22px/1 var(--display);letter-spacing:-.04em}
.unit,.duration,small{font-size:13px;font-weight:500;color:var(--faded)}
.duration{text-align:right}
.glyph{width:32px;height:32px;display:grid;place-items:center;font-size:19px;border-radius:12px;background:var(--tint);color:var(--tone)}
.s0{--tone:var(--et-action);--tint:var(--et-tonal)}
.s1{--tone:light-dark(#5b429b,#dfcaff);--tint:light-dark(#ebe3fc,#453858)}
.s2{--tone:var(--warn);--tint:var(--peach)}
.s3{--tone:var(--faded);--tint:var(--et-high)}
.s3 .glyph{border-radius:50%;line-height:1;padding-bottom:7px}
.s2 .glyph{border-radius:15px 15px 7px 7px}
.metric.s0{grid-row:span 3;background:var(--forest);color:#fff;border-radius:30px 8px 8px 30px;padding:26px 30px;grid-template-columns:min-content auto 1fr;grid-template-rows:auto 1fr auto;column-gap:12px;row-gap:4px}
.s0 .glyph{color:var(--forest);background:var(--leaf);border-radius:14px 14px 5px 14px}
.s0 .name{grid-column:2/4;color:var(--leaf);font-size:17px}
.s0 b{font:690 clamp(54px,6.6cqw,80px)/1.07 var(--display);letter-spacing:-.07em;grid-column:1/3;grid-row:2;justify-self:start;align-self:end}
.s0 .unit{grid-column:1/3;color:#f6fff9;font-size:16px}
.s0 .duration{color:#d1e5df;justify-self:start;font-size:14px}
.chart{width:min(14cqw,165px);aspect-ratio:1;position:absolute;right:7%;top:50%;translate:0 -50%;display:grid;place-items:center;color:var(--leaf);font-size:clamp(15px,1.9cqw,23px);font-weight:630;letter-spacing:-.035em}
.chart i{position:absolute;height:49%;width:3.3%;bottom:50%;transform-origin:50% 100%;transform:rotate(var(--turn))}
.chart i:before{display:block;content:"";height:32%;border-radius:9px;background:#ffffff30}
.chart .on:before{background:var(--leaf)}
.metric:hover{background:var(--et-high)}
.metric.s0:hover{background:color-mix(in srgb,var(--forest) 92%,var(--leaf))}
.metric[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--et-action);border-radius:24px}
.s0[aria-pressed=true]{box-shadow:inset 0 0 0 3px var(--leaf)}
.schedule header{margin-bottom:16px}
article{display:grid;grid-template-columns:clamp(114px,15%,180px) minmax(0,1fr);margin:10px 0 18px;gap:14px}
.rows{display:grid;gap:3px}
details{border-radius:7px;background:var(--et-paper)}
details:first-child{border-top-left-radius:22px;border-top-right-radius:22px}
details:last-child{border-bottom-left-radius:22px;border-bottom-right-radius:22px}
details[open]{background:var(--et-high);border-radius:22px}
summary{display:grid;grid-template-columns:88px 1fr auto 16px;gap:16px;align-items:center;font-weight:650;padding:16px 23px;list-style:none;border-radius:inherit}
summary:hover{background:color-mix(in srgb,var(--et-ink) 4%,transparent)}
summary:after{content:"";width:7px;height:7px;transform:rotate(45deg);border:solid var(--faded);border-width:0 1.8px 1.8px 0;justify-self:center}
[open] summary:after{transform:rotate(225deg)}
small{display:block;margin-top:3px}
.subject{min-width:0;overflow-wrap:anywhere;font-size:16px}
.state{display:inline-flex;align-items:center;gap:7px;border-radius:20px;padding:6px 12px;font-size:13px;font-weight:600;background:var(--tint,var(--et-high));color:var(--tone,var(--et-ink))}
.state:before{content:"";width:7px;height:7px;border-radius:99px;background:currentColor;flex:none}
.more,.empty{font-size:14px;line-height:1.7;color:var(--faded);overflow-wrap:anywhere}
.more{margin:0 24px;padding:12px 0 18px;border-top:1px solid var(--line)}
.empty{padding:28px;background:var(--et-paper);border-radius:22px}
@container attendance (max-width:940px){
  .summary{grid-template-columns:2fr 3fr}.chart{width:12cqw}.metric.s0{padding:20px}.metric{padding:12px;gap:6px;grid-template-columns:34px 1fr auto 45px}.duration:not(.s0 .duration){display:none}
}
@container attendance (max-width:710px){
  .summary{display:flex;flex-direction:column;gap:4px;margin:16px 0 24px}
  .metric.s0{border-radius:24px 24px 7px 7px;padding:16px 22px}
  .metric:nth-child(2){border-top-right-radius:7px}.metric:last-child{border-bottom-left-radius:24px}
  .chart{width:110px}.metric{min-height:58px;font-size:14px}.s0 b{font-size:44px}
  article{display:block}h4{padding:8px 2px}summary{grid-template-columns:50px 1fr auto 12px;gap:10px;padding:14px}
}
@container attendance (max-width:480px){
  summary{grid-template-columns:50px 1fr 12px;row-gap:6px}.state{grid-area:2/2;justify-self:start;font-size:12px}.chart{width:91px}
  .metric{grid-template-columns:32px 1fr auto 45px}.metric.s0{padding:15px}.s0 .duration{font-size:12px}
}
@media(prefers-reduced-motion:no-preference){
  :host-context(.et-motion) :is(button,summary,details){transition:background .16s,scale .16s,border-radius .19s var(--et-spring)}
  :host-context(.et-motion) button:active{scale:.98;border-radius:12px}
  :host-context(.et-motion) :is(.chart,.rows,.more){animation:et-in .19s ease-out}
  @keyframes et-in{from{opacity:0;translate:0 5px}}
}
</style><main><header><h2></h2><div class="segments"><button type="button" aria-pressed="true">Per les</button><button type="button" aria-pressed="false">Per lesuur</button></div></header><div class="summary"></div><section class="schedule"><header><h3></h3><button type="button" id="reset">Alles tonen</button></header><div class="days"></div></section></main>`;
  const q=selector=>shadow.querySelector(selector);
  const [lessonsButton,hoursButton]=shadow.querySelectorAll('.segments button');
  let byHour=false, filter=-1, signature='', days=[], totals=[], scheduled=false;
  const hidden=new Set();
  const rawTime=/(\d{1,2}:\d\d)\s*[-–]\s*(\d{1,2}:\d\d)/;
  function readCourse(course){
    const status=text(course.querySelector('p strong,strong'))||text(course.querySelector('p'));
    const reported=text(course.querySelector('.student-absence--reported'));
    const detail=text([...course.querySelectorAll('small:not(.student-absence--reported)')].at(-1));
    const time=rawTime.exec(detail);
    const rest=time?clean(detail.slice(time.index+time[0].length)):detail;
    const [code,...teacher]=rest.split(/\s+[-–]\s+/);
    const parts=code.split('-');
    const label=status.replace(/\s*\(\d{1,2}:\d\d\s*[-–]\s*\d{1,2}:\d\d\)\s*$/,'');
    const combined=label+' '+reported;
    let kind=-1;
    if(/niet geregistreerd/i.test(label))kind=3;
    else if(/ongeoorloofd/i.test(combined))kind=2;
    else if(/geoorloofd/i.test(combined))kind=1;
    else if(/^aanwezig\b/i.test(label))kind=0;
    return {status,reported,detail,kind,label,subject:parts[1]||code||label||'Les',
      subtitle:[parts[1]?parts[0]:'',teacher.join(' – ')].filter(Boolean).join(' · '),
      start:time?.[1],end:time?.[2]};
  }
  function readDays(scope){
    return [...scope.querySelectorAll('.student-absence--day')].map(day=>{
      const title=text(day.querySelector('.student-absence--day-title'));
      const blocks=[];
      day.querySelectorAll('.student-absence--course').forEach(course=>{
        const item=readCourse(course);
        const prev=blocks.at(-1);
        // Keep split registrations or different explanations distinct.
        if(prev && item.start && prev.detail===item.detail && prev.label===item.label && prev.reported===item.reported){
          prev.hours.push(item.status);
        }else blocks.push({...item,hours:[item.status]});
      });
      return {title:names[title.toLowerCase()]||title,blocks};
    }).filter(day=>day.blocks.length);
  }
  function matchesSummary(n){
    return /aantal\s*lesuren/i.test(n.textContent)&&/aantal\s*uren/i.test(n.textContent);
  }
  function getStats(scope){
    const panels=new Map();
    const nodes=scope.querySelectorAll('h2,h3,h4,h5,h6,div,p,span,strong,dt,legend,header');
    for(const n of nodes){
      if(n.closest('.student-absence--day')||n.childElementCount>3)continue;
      const i=labels.findIndex(l=>l.toLowerCase()===text(n).toLowerCase());
      if(i<0||panels.has(i))continue;
      let box=n.parentElement;
      while(box&&box!==scope&&!matchesSummary(box))box=box.parentElement;
      if(!box||box===scope||box.querySelector('.student-absence--day'))continue;
      const full=text(box);
      if((full.match(/aantal\s*lesuren/ig)||[]).length!==1)continue;
      const match=/aantal\s*lesuren\s*:?\s*(\d+(?:[,.]\d+)?)[\s\S]*?aantal\s*uren\s*:?\s*(\d+(?:[,.]\d+)?)/i.exec(full);
      if(match)panels.set(i,{box,count:Number(match[1].replace(',','.')),duration:match[2]});
    }
    return panels;
  }
  function changeView(hours){
    byHour=hours;
    root.classList.toggle('et-per-block',!hours&&host.isConnected);
    lessonsButton.setAttribute('aria-pressed',!hours);
    hoursButton.setAttribute('aria-pressed',hours);
    q('.schedule').hidden=hours;
    q('.summary').hidden=hours;
  }
  lessonsButton.onclick=()=>changeView(false);
  hoursButton.onclick=()=>changeView(true);
  q('#reset').onclick=()=>{filter=-1;renderList();q('.summary button')?.focus()};
  function renderList(){
    const visible=days.map(day=>({...day,blocks:day.blocks.filter(b=>filter===-1||b.kind===filter)})).filter(d=>d.blocks.length);
    const count=visible.reduce((n,d)=>n+d.blocks.length,0);
    q('h3').textContent=(filter<0?'Lessen':labels[filter])+' · '+count;
    q('#reset').hidden=filter<0;
    [...q('.summary').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===filter));
    const list=q('.days');
    list.replaceChildren();
    if(!count)list.append(el('p','empty','Geen lessen met deze status in deze periode.'));
    for(const day of visible){
      const section=el('article');
      section.append(el('h4','',day.title));
      const rows=el('div','rows');
      for(const b of day.blocks){
        const details=el('details');
        const summary=el('summary');
        const when=el('time','',b.start||'—');
        when.append(el('small','',b.end));
        const lesson=el('div','subject',b.subject);
        if(b.subtitle)lesson.append(el('small','',b.subtitle));
        const chip=el('span','state s'+b.kind,b.label||'Status onbekend');
        summary.append(when,lesson,chip);
        const more=el('div','more');
        if(b.detail)more.append(el('div','',b.detail));
        more.append(el('div','',b.hours.length+(b.hours.length===1?' lesuur':' lesuren')+' · '+[...new Set(b.hours)].join(' · ')));
        if(b.reported)more.append(el('div','',b.reported));
        details.append(summary,more);rows.append(details);
      }
      section.append(rows);list.append(section);
    }
  }
  function renderSummary(){
    const group=q('.summary');
    group.replaceChildren();
    const total=totals.reduce((sum,t)=>sum+t.count,0);
    totals.forEach(({count,duration},i)=>{
      const b=el('button','metric s'+i);b.type='button';
      const glyph=el('span','glyph',['✓','–','!','…'][i]);
      glyph.setAttribute('aria-hidden','true');
      const name=el('span','name',labels[i]);
      const value=el('b','',String(count).replace('.',','));
      const unit=el('span','unit',count===1?'lesuur':'lesuren');
      b.append(glyph,name,value,unit);
      if(duration!=null)b.append(el('small','duration',duration+' uur'));
      if(i===0&&total>0){
        const chart=el('span','chart');
        chart.setAttribute('aria-hidden','true');
        chart.style.setProperty('--fraction',String(count/total));
        // A dial divided into one segment per scheduled period, with no percentage claim.
        const n=Math.min(60,Math.ceil(total));
        for(let k=0;k<n;k++){
          const tick=el('i',k<n*count/total?'on':'');
          tick.style.setProperty('--turn',k/n+'turn');
          chart.append(tick);
        }
        chart.append(el('span','',count+' / '+total));
        b.append(chart);
      }
      b.onclick=()=>{filter=filter===i?-1:i;renderList()};
      group.append(b);
    });
  }
  function release(){
    for(const n of hidden)n.removeAttribute('data-et-original');
    hidden.clear();
  }
  function update(){
    const day=document.querySelector('.student-absence--day .student-absence--course');
    if(!day){release();host.remove();root.classList.remove('et-per-block');signature='';return}
    const scope=day.closest('.content')||day.closest('.abstract-absentie-page')||day.closest('.content-wrapper');
    if(!scope)return;
    const period=scope.querySelector('.week-header')||document.querySelector('.abstract-absentie-page .week-header');
    const stats=getStats(scope);
    const data=readDays(scope);
    // Keep the portal as-is if the format cannot be decoded reliably.
    if(!data.length||data.some(d=>d.blocks.some(b=>!b.status)))return;
    const label=text(period);
    const next=JSON.stringify([label,data,[...stats].map(([i,s])=>[i,s.count,s.duration])]);
    if(next===signature&&host.isConnected&&[...hidden].every(n=>n.isConnected)&&[...scope.querySelectorAll('.student-absence--day')].every(n=>hidden.has(n)))return;
    signature=next;
    release();
    days=data;
    const all=data.flatMap(d=>d.blocks);
    const unknown=all.some(b=>b.kind<0);
    totals=labels.map((_,i)=>stats.get(i)||{count:all.filter(b=>b.kind===i).reduce((sum,b)=>sum+b.hours.length,0)});
    const mark=n=>{if(n&&n!==scope&&!n.contains(host)&&!n.querySelector('input,select,form,button,a[href],.header-tabs,.s5-filterbar')){hidden.add(n);n.setAttribute('data-et-original','')}};
    if(stats.size===4)for(const {box} of stats.values())mark(box);
    if(period&&scope.contains(period))mark(period);
    const nativeDays=[...scope.querySelectorAll('.student-absence--day')];
    for(const n of nativeDays)mark(n);
    for(const heading of scope.querySelectorAll('h2,h3,h4,h5,.week-header,.student-absence--week-title')){
      if(/\/\s*week\s*\d+$/i.test(text(heading)))mark(heading);
    }
    // Hide an emptied wrapper only when it contains no other content or controls.
    for(const n of [...hidden]){
      let p=n.parentElement;
      while(p&&p!==scope&&scope.contains(p)&&!p.contains(host)&&!p.querySelector('input,select,form,button,a[href],.s5-filterbar')&&[...p.childNodes].every(c=>hidden.has(c)||!text(c))){
        mark(p);p=p.parentElement;
      }
    }
    const anchor=[...scope.children].find(n=>n!==host&&(n.contains(day)||[...hidden].some(part=>n.contains(part))));
    if(!anchor||!nativeDays.every(n=>hidden.has(n))){
      release();host.remove();root.classList.remove('et-per-block');return;
    }
    if(host.nextElementSibling!==anchor)anchor.before(host);
    const dates=label.match(/\d{1,2}-\d{1,2}-\d{4}/g);
    const fmt=(str,year)=>{const [d,m,y]=str.split('-');return new Date(+y,+m-1,+d).toLocaleDateString('nl-NL',{day:'numeric',month:'long',year:year?'numeric':undefined})};
    q('h2').textContent=dates?.length===2?fmt(dates[0],dates[0].slice(-4)!==dates[1].slice(-4))+' – '+fmt(dates[1],true):label||'Mijn lessen';
    filter=-1;
    renderSummary();
    if(stats.size!==4&&unknown)q('.chart')?.remove();
    renderList();
    changeView(byHour);
  }
  update();
  new MutationObserver(records=>{
    if(scheduled||!records.some(r=>r.target.parentElement?.closest('.l-flex-content,.content-wrapper,.abstract-absentie-page')||r.target.matches?.('.l-flex-content,.content-wrapper')))return;
    scheduled=true;
    requestAnimationFrame(()=>{scheduled=false;update()});
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
})();