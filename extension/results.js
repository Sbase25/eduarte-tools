(() => {
  if (!/^\/resultaten\/?$/i.test(location.pathname)) return;
  const root=document.documentElement;
  const host=document.createElement('div');
  host.id='et-forest';
  const shadow=host.attachShadow({mode:'open'});
  globalThis.EduarteLocale?.bind(shadow,"h1,th,#native,#loading,.switch,.switch button,#calculator,.label span,aside h2,footer small,#st-count,#st-hint,#st-note,.metrics div,.st-fields label,.add-line label,.ends span,.st-advice,#st-grade-calculator-pane button");
  shadow.innerHTML=`<style>
*{box-sizing:border-box}
[hidden]{display:none!important}
main{
  --panel-width:clamp(320px,29vw,396px);
  display:flex;flex-direction:column;max-width:1460px;margin:auto;height:100dvh;min-height:440px;
  padding:clamp(18px,2.4vw,36px) clamp(18px,3vw,48px) 16px;
  color:var(--et-ink);font:14px/1.4 var(--ui,system-ui);font-variant-numeric:tabular-nums
}
button,input,select{color:inherit;font:inherit;background:none;border:0;padding:0}
button,select{cursor:pointer}
:focus-visible{outline:2px solid var(--et-action);outline-offset:2px}
#menu{display:none}
header,.label,.subject,footer,.tools,.switch,#calculator{display:flex;align-items:center;justify-content:space-between;gap:10px}
header{margin-bottom:20px;flex-wrap:wrap}
h1,h2,.score,.subject b{font-family:var(--display,system-ui);font-weight:680;letter-spacing:-.03em;margin:0;font-variant-numeric:tabular-nums}
h1{font-size:clamp(28px,2.45vw,36px);line-height:1.16;letter-spacing:-.04em}
h2{font-size:16px}
.frame{display:flex;flex-direction:column;min-height:0;flex:1;background:var(--et-paper);border:1px solid var(--line);border-radius:16px;overflow:hidden}
.tools{flex:none;padding:0 12px;min-height:54px;background:color-mix(in srgb,var(--et-ink) 2%,var(--et-paper));border-bottom:1px solid var(--line)}
.switch{gap:3px}
.switch button,#calculator{font-size:13px;font-weight:625;padding:0 15px;height:34px;border-radius:6px;background:var(--et-high);white-space:nowrap}
.switch button:first-child{border-radius:19px 6px 6px 19px}
.switch button:last-child{border-radius:6px 19px 19px 6px}
.switch button:hover{background:var(--et-tonal)}
.switch button[aria-pressed=true]{color:var(--et-action-ink);background:var(--et-action);border-radius:21px}
#calculator{border-radius:10px;gap:7px;background:var(--et-tonal);color:var(--et-action);height:36px}
#calculator svg{width:18px;height:18px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#calculator:hover,#calculator[aria-expanded=true]{background:var(--et-action);color:var(--et-action-ink)}
#calculator[aria-expanded=true]{border-radius:10px 10px 0 0;padding-bottom:9px;height:45px;align-self:end}
.badge{font-size:11px;font-weight:700;min-width:19px;border-radius:50%;line-height:19px;background:var(--forest);color:var(--leaf)}
.badge:empty,#calculator[aria-expanded=true] .badge{display:none}
.sheet{position:relative;min-height:0;flex:1;overflow:hidden;isolation:isolate}
.layout{display:grid;grid-template-columns:minmax(0,1fr) var(--panel-width);height:100%}
.layout>section,aside{min-width:0;min-height:0;overflow:auto;scrollbar-width:thin;padding:12px 18px 16px}
aside{border-left:1px solid var(--line);padding-inline:20px}
.layout>section:has(#matrix-grid){padding:0}
.label:has(+ #list #matrix-grid){display:none}
#list:has(#matrix-grid){display:block}
#matrix-grid{border-spacing:0;border-collapse:separate;width:100%;font-size:14px;table-layout:fixed;text-align:center}
#matrix-grid :is(th,td){height:48px;border-bottom:1px solid var(--line);border-right:1px solid var(--line);padding:0}
#matrix-grid tr>:last-child{border-right:0}
#matrix-grid th{font-weight:570;background:var(--et-paper)}
#matrix-grid thead th{height:42px;font-size:12px;color:var(--faded);position:sticky;top:0;z-index:2;background:var(--et-paper)}
#matrix-grid tr>th:first-child{width:clamp(142px,16vw,206px);padding:7px 16px;text-align:left;overflow-wrap:anywhere;position:sticky;left:0;z-index:1}
#matrix-grid thead tr>th:first-child{z-index:3}
#matrix-grid .score{display:grid;place-items:center;width:100%;height:100%;background:transparent;font:570 14px/1.2 var(--ui);letter-spacing:0;border-radius:0;padding:4px;overflow-wrap:anywhere;scroll-margin-left:clamp(142px,16vw,206px);scroll-margin-top:44px}
#matrix-grid button.score:hover{background:var(--et-tonal);outline:0}
#matrix-grid .low{text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:2px}
#matrix-grid .score[aria-pressed=true]{background:var(--et-tonal);color:var(--et-ink);box-shadow:inset 0 0 0 2px var(--et-action);font-weight:730}
#matrix-grid .score:focus-visible{outline:2px solid var(--et-action);outline-offset:-4px}
#matrix-grid tbody tr:hover :is(th,td:not(.blank)){background:color-mix(in srgb,var(--et-action) 4%,var(--et-paper))}
#matrix-grid .blank{background:repeating-linear-gradient(45deg,transparent 0 6px,color-mix(in srgb,var(--et-ink) 3%,transparent) 6px 12px)}
.label,aside h2{min-height:36px;margin-bottom:6px}
aside h2{display:flex;align-items:center}
.label span,.muted,time,.line label,small{font-size:12px;color:var(--faded)}
#list{display:grid;gap:3px}
.line{display:grid;grid-template-columns:minmax(0,1fr) 92px 55px 45px;gap:10px;align-items:center;background:var(--et-paper);border-radius:6px;padding:8px 14px;min-height:51px}
.line:first-child{border-top-left-radius:19px;border-top-right-radius:19px}
.line:last-child{border-bottom-left-radius:19px;border-bottom-right-radius:19px}
.line>div{display:flex;align-items:baseline;gap:8px 12px;flex-wrap:wrap;overflow-wrap:anywhere}
.line strong{font-weight:610;font-size:14px}
.line .muted:empty{display:none}
.line label{text-align:right;white-space:nowrap}
.line input{width:35px;text-align:center;padding:4px 0;margin-left:4px;font-weight:610;color:var(--et-ink);border-radius:8px;background:var(--et-high);font-variant-numeric:tabular-nums}
.line time{text-align:right}
.line:hover{background:color-mix(in srgb,var(--et-ink) 3%,var(--et-paper))}
.score{background:var(--et-high);border-radius:11px;font-size:16px;line-height:32px;text-align:center;min-width:43px;justify-self:end}
.low{color:var(--warn)}
.score.low{background:var(--peach)}
.score[aria-pressed=true]{background:var(--leaf);color:var(--forest);border-radius:22px}
.line:has([aria-pressed=true]){background:var(--et-tonal);border-radius:18px}
button.score:hover{outline:1px solid var(--et-action);border-radius:20px}
.subject{min-height:42px;width:100%;font-size:13px;font-weight:560;text-align:left;border-bottom:1px solid var(--line);padding:4px 6px;gap:5px}
.subject span{overflow-wrap:anywhere}
.subject b{font-size:16px;white-space:nowrap}
.subject b::after{content:"›";font-size:15px;margin-left:7px;color:var(--faded)}
.subject:hover,.subject[aria-pressed=true]{color:var(--et-action);background:var(--et-tonal);border-color:transparent;border-radius:11px}
#native{color:var(--et-action);font-size:13px;font-weight:600}
#native:hover{text-decoration:underline}
footer{justify-content:space-between;gap:12px;margin:10px 0 0}
footer:has(small:empty:only-child){display:none}
@media(max-width:1100px){
  main{padding-inline:16px}
  .line{grid-template-columns:minmax(0,1fr) 78px 44px;gap:6px;padding:7px 6px}
  .line time{grid-row:2}.line time:empty{display:none}
  .line>div{gap:1px 5px}
  .line strong{font-size:13px}
  .label span{max-width:50%;text-align:right}
}
@media(max-width:959px){#menu{display:block;color:var(--et-action);font-weight:600}}
@media(max-width:850px){
  main{padding:14px 10px;min-height:350px}
  header{margin-bottom:12px}
  .layout{display:block;overflow:auto}
  .layout>section{padding-inline:10px}
  aside{border:0;border-top:1px solid var(--line)}
  .tools{padding-inline:8px;gap:5px;min-height:50px}
  .switch button,#calculator{padding-inline:11px}
  .st-cc-open .layout{padding-bottom:var(--mobile-panel)}
  .sheet{--mobile-panel:min(60%,440px)}
  #matrix-grid tr>th:first-child{width:128px;padding-inline:10px;font-size:13px}
}
@media(max-width:540px){
  .calc-name{display:none}
  #native{max-width:100px;font-size:12px}
  h1{font-size:24px}
  .switch button{padding-inline:9px}
}
@media(prefers-reduced-motion:no-preference){
  :host-context(.et-motion) :is(button,.line){transition:background .16s,color .16s,transform .16s,border-radius .18s cubic-bezier(.2,.8,.2,1.14)}
  :host-context(.et-motion) .score.st-new-pick{animation:et-score-pick .19s cubic-bezier(.2,.76,.22,1.16)}
  @keyframes et-score-pick{from{transform:scale(.91);border-radius:17px}to{transform:scale(1)}}
  :host-context(.et-motion) button:active{transform:scale(.97)}
}
main[aria-busy=true] .frame,main[aria-busy=true] footer{display:none}
#loading{margin:0;padding:16px 0;color:var(--faded);font-size:14px;display:flex;align-items:center;gap:12px}
#loading::before{content:"";width:15px;height:15px;border-radius:50%;border:2px solid var(--et-tonal);border-top-color:var(--et-action)}
@media(prefers-reduced-motion:no-preference){:host-context(.et-motion) #loading::before{animation:wait .8s linear infinite}}
@keyframes wait{to{transform:rotate(1turn)}}
</style>
<main>
  <header>
    <button id="menu">← Menu</button>
    <h1>Cijfers</h1>
    <button id="native" hidden>Matrix en toetsdetails ↗</button>
  </header>
  <p id="loading" role="status" hidden>Cijfers ophalen…</p>
  <div class="frame">
    <div class="tools">
      <div class="switch" role="group" aria-label="Weergave">
        <button id="matrix">Matrix</button><button id="recent">Alle</button><button id="group">Per vak</button>
      </div>
      <button id="calculator" aria-expanded="false" aria-controls="st-grade-calculator-pane" title="Cijfercalculator" aria-label="Cijfercalculator">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="3"/><path d="M8 7h8M8 12h.2M12 12h.2M16 12h.2M8 16h.2M12 16h.2M16 16h.2"/></svg>
        <span class="calc-name">Calculator</span><span class="badge"></span>
      </button>
    </div>
    <div class="sheet">
      <div class="layout">
        <section><div class="label"><h2>Alle resultaten</h2><span>Klik op een cijfer om te rekenen</span></div><div id="list"></div></section>
        <aside><h2>Per vak</h2><div id="subjects"></div></aside>
      </div>
    </div>
  </div>
  <footer><small></small></footer>
</main>`;
  const q=s=>shadow.querySelector(s);
  function node(tag,text,cls){
    const e=document.createElement(tag);e.className=cls||'';e.textContent=text;return e;
  }
  const format=n=>n.toLocaleString('nl-NL',{minimumFractionDigits:1,maximumFractionDigits:2});
  const number=el=>Number(el.value.trim().replace(',','.'));
  let marks=[],matrix=true,grouped=false,calculator=null,filter='',enabled=true,min=1,max=10,threshold=5.5;
  const back=node('button','Mijn cijfers');
  back.id='et-forest-return';
  back.type='button';
  let waiting=false, timer, nativeChosen=false;
  function showNative(){
    nativeChosen=true;
    clearTimeout(timer);
    if(calculator?.isVisible)calculator.hide();
    root.classList.remove('et-forest-open');
    if(back.isConnected)back.focus();
  }
  back.onclick=()=>{nativeChosen=false;root.classList.add('et-forest-open')};
  q('#native').onclick=showNative;
  // Give the live Wicket table time to load without displaying a second, empty matrix.
  if(root.classList.contains('et-studio') && document.querySelector('nav.navigation--student, table.result-overview--table')){
    waiting=true;
    q('main').setAttribute('aria-busy','true');
    q('#loading').hidden=false;
    document.body.append(host);
    root.classList.add('et-forest-open');
    timer=setTimeout(()=>{if(waiting)showNative()},3500);
  }
  q('#menu').onclick=()=>q('#native').click();
  q('#calculator').onclick=()=>calculator.isVisible?calculator.hide():calculator.show(true);
  q('#matrix').onclick=()=>{filter='';matrix=true;grouped=false;render()};
  q('#recent').onclick=()=>{filter='';matrix=false;grouped=false;render()};
  q('#group').onclick=()=>{filter='';matrix=false;grouped=true;render()};
  function updateWeight(source){
    for(const input of shadow.querySelectorAll('.line input')){
      if(input.dataset.mark===source.key)input.value=String(source.weight).replace('.',',');
    }
    for(const score of shadow.querySelectorAll('button.score')){
      if(score.dataset.key!==source.key)continue;
      score.title=[source.subject,source.description,source.value].filter(Boolean).join(' · ')+' ('+source.weight+'×)';
      score.setAttribute('aria-label',score.title);
    }
    const group=marks.filter(m=>m.subject===source.subject);
    if(group[0]?.final)return;
    const avg=EduarteGradeCalculator.calculateGradeSummary(group.filter(m=>m.numeric),NaN,NaN,min,max);
    const b=[...shadow.querySelectorAll('.subject')].find(b=>b.firstElementChild.textContent===source.subject)?.lastElementChild;
    if(avg&&b){b.textContent=format(avg.weightedAverage);b.classList.toggle('low',avg.weightedAverage<threshold)}
  }
  function makeScore(mark){
    const interactive=mark.numeric&&enabled;
    const score=node(interactive?'button':'span',mark.value,'score'+(mark.numeric&&mark.result<threshold?' low':''));
    const title=[mark.subject,mark.description,mark.value].filter(Boolean).join(' · ');
    score.title=interactive?title+' ('+mark.weight+'×)':title;
    if(interactive){
      score.dataset.key=mark.key;
      score.setAttribute('aria-label',score.title);
      score.onclick=()=>{calculator.toggleGrade(mark);calculator.show();score.classList.toggle("st-new-pick",score.getAttribute("aria-pressed")==="true");score.onanimationend=()=>score.classList.remove("st-new-pick")};
    }
    return score;
  }
  function drawMatrix(list){
    const groups=new Map();
    for(const mark of marks){
      if(!groups.has(mark.subject))groups.set(mark.subject,[]);
      groups.get(mark.subject).push(mark);
    }
    const count=Math.max(...Array.from(groups.values(),g=>g.length));
    const grid=node('table','');
    grid.id='matrix-grid';
    grid.setAttribute('aria-label','Cijfers per vak in de volgorde van Eduarte');
    grid.style.minWidth='calc(clamp(142px,16vw,206px) + '+(count*62)+'px)';
    const head=grid.createTHead().insertRow();
    for(let i=0;i<=count;i++){
      const label=node('th',i?'Toets '+i:'Vak');
      label.scope='col';
      head.append(label);
    }
    const body=grid.createTBody();
    for(const [name,grades] of groups){
      const tr=body.insertRow(),label=node('th',name);
      label.scope='row';
      tr.append(label);
      for(let i=0;i<count;i++){
        const cell=tr.insertCell();
        if(grades[i])cell.append(makeScore(grades[i]));
        else cell.className='blank';
      }
    }
    list.append(grid);
  }
  function render(){
    const list=q('#list'),side=q('#subjects');
    list.replaceChildren();side.replaceChildren();
    q('#matrix').setAttribute('aria-pressed',matrix);
    q('#recent').setAttribute('aria-pressed',!matrix&&!grouped);
    q('#group').setAttribute('aria-pressed',grouped);
    const dated=marks.some(m=>m.date);
    q('#recent').textContent=dated?'Laatste':'Alle';
    const listTitle=grouped?'Per vak':dated?'Laatste resultaten':'Alle resultaten';
    q('.label h2').textContent=filter||(globalThis.EduarteLocale?.translate(listTitle)??listTitle);
    const subjects=[...new Set(marks.map(m=>m.subject))].sort((a,b)=>a.localeCompare(b,'nl'));
    for(const subject of subjects){
      const group=marks.filter(m=>m.subject===subject);
      const scores=group.filter(m=>m.numeric);
      const avg=EduarteGradeCalculator.calculateGradeSummary(scores,NaN,NaN,min,max);
      const button=node('button','','subject');
      const value=group[0].final || (avg?format(avg.weightedAverage):group[0].value);
      button.append(node('span',subject),node('b',value,Number(value.replace(',','.'))<threshold?'low':''));
      button.setAttribute('aria-pressed',filter===subject);
      button.title=group[0].final?'Resultaat uit Eduarte':'Gemiddelde van beschikbare cijfers';
      button.onclick=()=>{matrix=false;filter=filter===subject?'':subject;grouped=true;render()};
      side.append(button);
    }
    if(matrix){drawMatrix(list);calculator?.setGrades(marks);return}
    const ordered=marks.filter(m=>!filter||m.subject===filter).sort((a,b)=> (grouped?a.subject.localeCompare(b.subject,'nl'):0)|| (b.date||0)-(a.date||0));
    for(const mark of ordered){
      const row=node('div','','line');
      const info=node('div','');
      info.append(node('strong',mark.subject),node('div',mark.description,'muted'));
      row.append(info);
      if(mark.numeric&&enabled){
        const label=node('label','weging ');
        const weight=node('input','');
        weight.dataset.mark=mark.key;weight.inputMode='decimal';weight.value=String(mark.weight).replace('.',',');
        weight.setAttribute('aria-label','Weging '+mark.subject+' '+mark.value);
        weight.onchange=()=>{
          const n=number(weight);
          if(n>0&&Number.isFinite(n))mark.weight=n;
          updateWeight(mark);calculator.setGrades(marks);
        };
        label.append(weight);row.append(label);
      }else row.append(node('span',''));
      row.append(node('time',mark.date?new Date(mark.date).toLocaleDateString('nl-NL',{day:'numeric',month:'short'}):''));
      row.append(makeScore(mark));list.append(row);
    }
    calculator?.setGrades(marks);
  }
  function update(){
    const table=document.querySelector('table.result-overview--table');
    if(!table){if(!waiting)root.classList.remove('et-forest-open');return}
    const grades=new Map(EduarteApi.getGrades(document,{minimum:min,maximum:max}).map(g=>[g.element,g]));
    const prev=new Map(marks.map(m=>[m.key,m]));
    const items=[];
    document.querySelectorAll('table.result-overview--table tbody tr').forEach((row,idx)=>{
      const subject=row.querySelector('.result-overview--course')?.textContent.trim();
      if(!subject)return;
      const final=row.querySelector('.is-average .grade-structure--grade,td:last-child:not(.result-overview--grades) .lozange')?.textContent.trim()||'';
      const cells=[...row.querySelectorAll('td.result-overview--grades .lozange,td.result-overview--grades .grade-structure--grade:not(.lozange *)')].filter(e=>!e.closest('.is-average,.jcarousel-clone')&&e.textContent.trim());
      if(!cells.length&&final)cells.push(row.querySelector('.is-average,td:last-child'));
      cells.forEach((el,i)=>{
        const g=grades.get(el),value=g?format(g.result):el.textContent.trim();
        const key=[subject,idx,i,value].join('|');
        const date=el.dataset.date||el.querySelector('time')?.dateTime;
        const description=el.dataset.description||el.dataset.toets||el.getAttribute('title')||(g&&cells.length>1?'Toets '+(i+1):'');
        items.push({key,subject,description,final,date:date?Date.parse(date):0,numeric:!!g,result:g?.result,
          value,weight:prev.get(key)?.weight??g?.weight??1,unknown:g&&!g.hasWeight});
      });
    });
    if(!items.length){if(!waiting)root.classList.remove('et-forest-open');return}
    clearTimeout(timer);
    waiting=false;
    q('main').removeAttribute('aria-busy');
    q('#loading').hidden=true;
    marks=items;
    if(!marks.some(m=>m.subject===filter))filter='';
    const period=document.querySelector('[data-periode]')?.dataset.periode||document.querySelector('.content select option:checked')?.textContent.match(/periode\s+\d+/i)?.[0];
    q('h1').textContent=period?(/^\d+$/.test(period)?'Periode '+period:period):'Cijfers';
    q('footer small').textContent=enabled?(marks.some(m=>m.unknown)?'Zonder opgegeven weging telt een cijfer 1×. Pas dit aan in de calculator.':'Klik op een cijfer om het mee te laten tellen.'):'';
    if(!host.isConnected)document.body.append(host);
    if(!back.isConnected)table.before(back);
    if(!nativeChosen)root.classList.add('et-forest-open');
    render();
  }
  chrome.storage.local.get(['eduarteGradesEnabled','eduartePassThreshold','eduarteGradeMinimum','eduarteGradeMaximum'],s=>{
    enabled=s.eduarteGradesEnabled!==false;
    threshold=Number(s.eduartePassThreshold)||5.5;
    min=Number(s.eduarteGradeMinimum??1);max=Number(s.eduarteGradeMaximum??10);
    q('#calculator').hidden=q('.label span').hidden=!enabled;
    if(enabled)calculator=new EduarteStudyPane(shadow,{min,max,threshold,updateWeight});
    document.addEventListener('et-matrix-change',update);
    update();
  });
})();