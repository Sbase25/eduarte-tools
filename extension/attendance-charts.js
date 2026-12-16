// Accessible charts, derived exclusively from the currently displayed legends.
(() => {
  const page=location.pathname.replace(/\/$/,'');
  const absent=page==='/presentie/absentie';
  if(!absent&&page!=='/presentie/presentie')return;
  const titles=absent?['Absentiemeldingen','Urenoverzicht','Percentage uren']:['Presentie','Percentage','Stage'];
  const root=document.documentElement;
  const node=(tag,cls,value)=>{
    const n=document.createElement(tag);n.className=cls||'';
    if(value!=null)n.textContent=value;
    return n;
  };
  const host=node('section');
  host.id='et-attendance-stats';
  const shadow=host.attachShadow({mode:'open'});
  shadow.innerHTML = `<style>
    :host{container-type:inline-size;display:block;font:15px/1.45 var(--ui);color:var(--et-ink)}
    *{box-sizing:border-box}[hidden]{display:none!important}
    header{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;margin:8px 0 22px}
    h2,h3,b,strong{font-family:var(--display);line-height:1.16;letter-spacing:-.035em;margin:0;font-weight:690}
    h2{font-size:clamp(23px,2.7cqw,33px)}h3{font-size:20px}
    button{font:600 14px var(--ui);padding:11px 18px;background:var(--et-tonal);color:var(--et-action);border:0;border-radius:28px;cursor:pointer}
    button:hover{background:var(--et-action);color:var(--et-action-ink)}
    button:focus-visible{outline:2px solid currentColor;outline-offset:3px}
    .grid{display:grid;grid-template-columns:1fr 1.24fr;gap:6px;margin-bottom:32px;font-variant-numeric:tabular-nums}
    article{border-radius:8px 32px 8px 8px;padding:26px 30px;background:var(--et-paper)}
    article:last-child{border-radius:8px 8px 32px 8px}
    .main{grid-row:span 2;display:flex;flex-direction:column;justify-content:space-between;align-items:center;background:var(--forest);color:#f7fffa;border-radius:32px 8px 8px 32px}
    .main h3{align-self:flex-start;color:var(--leaf)}
    .dial{display:grid;place-items:center;position:relative;width:min(245px,86%);aspect-ratio:1;margin:24px auto}
    .dial svg{width:100%;height:100%;position:absolute;inset:0;transform:rotate(-90deg)}
    .dial div{text-align:center}.dial b{font-size:clamp(48px,6cqw,64px);letter-spacing:-.065em;display:block}.dial span{font-size:15px;color:#dcf4ea}
    .keys{width:100%;display:flex;flex-wrap:wrap;justify-content:center;gap:12px 24px;font-size:14px}
    .key{display:inline-flex;align-items:center;gap:8px}
    .key:before{content:"";width:11px;height:11px;border-radius:4px;background:var(--dot);flex:none}
    .c0{--dot:var(--et-action)}.c1{--dot:light-dark(#b55431,#ffb799)}.c2{--dot:light-dark(#7150ae,#ccbcff)}
    .main .c0{--dot:var(--leaf)}.main .c1{--dot:#ffb799}
    .top,.row{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
    strong{font-size:29px;font-weight:660;letter-spacing:-.04em}
    .row{padding:9px 0;color:var(--faded)}.row+.row{border-top:1px solid var(--line)}
    .row b{color:var(--et-ink);font-size:17px}
    .bar{margin:20px 0 10px;display:flex;gap:4px;background:var(--et-high);border-radius:12px;height:14px}
    .bar:has(i){background:transparent}
    i{display:block;background:var(--dot);border-radius:6px;min-width:4px}
    .empty{color:var(--faded);padding:12px 0}
    @container(max-width:735px){.grid{grid-template-columns:1fr}.grid article{border-radius:24px;padding:22px}.dial{width:190px;margin-block:14px}}
    @media(prefers-reduced-motion:no-preference){:host-context(.et-motion) .bar{animation:scale-in .2s ease-out;transform-origin:left}:host-context(.et-motion) .dial{animation:scale-in .2s ease-out}@keyframes scale-in{from{scale:.93;opacity:0}}}
  </style><header><h2></h2><button type="button" aria-pressed="false">Originele grafieken</button></header><div class="grid"></div>`;
  globalThis.EduarteLocale?.bind(shadow,"h2,h3,button,.key,.row b,.top strong,.dial span");
  const format=(n,unit='')=>n.toLocaleString('nl-NL',{maximumFractionDigits:2})+unit;
  const grid=shadow.querySelector('.grid'),switcher=shadow.querySelector('button');
  shadow.querySelector('h2').textContent=absent?'Mijn afwezigheid':'Mijn aanwezigheid';
  let previous='', sources=[], pending=false;
  const showOriginal=original=>{
    root.classList.toggle('et-legend-view',!original);
    grid.hidden=original;switcher.setAttribute('aria-pressed',original);
    switcher.textContent=original?'Terug naar overzicht':'Originele grafieken';
  };
  switcher.onclick=()=>showOriginal(!grid.hidden);
  function source(scope,title){
    const heading=[...scope.querySelectorAll('h1,h2,h3,h4,h5,h6,[role=heading]')].find(h=>h.textContent.trim()===title);
    if(!heading)return null;
    let box=heading.parentElement;
    while(box&&box!==scope&&!box.querySelector('li'))box=box.parentElement;
    if(!box||box===scope||box.querySelector('a[href],input,select,button'))return null;
    const items=[...box.querySelectorAll('li')].map(li=>{
      const match=/^(.+?)\s*\(([\d.,]+)\s*%?\)$/.exec(li.textContent.trim());
      return match?{label:match[1],value:Number(match[2].replace(',','.'))}:null;
    });
    if(!items.length||items.some(item=>!item||!Number.isFinite(item.value)))return null;
    return {box,items};
  }
  function chart(items){
    const card=node('article','main');
    card.append(node('h3','',absent?'Verdeling van afwezige uren':'Aanwezigheid in uren'));
    const dial=node('div','dial');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 240 240');svg.setAttribute('aria-hidden','true');
    const total=items.reduce((sum,item)=>sum+item.value,0);
    const primary=items[0];
    const radius=106, length=2*Math.PI*radius;
    const ring=(color,value)=>{
      const circle=document.createElementNS(svg.namespaceURI,'circle');
      for(const [k,v] of Object.entries({cx:120,cy:120,r:radius,fill:'none',stroke:color,'stroke-width':19,'stroke-dasharray':(value*length)+' '+length,'stroke-linecap':'butt'}))circle.setAttribute(k,v);
      svg.append(circle);
    };
    ring(total?'#ffb799':'#ffffff32',1);
    if(primary.value>0)ring('var(--leaf)',primary.value/total);
    const middle=node('div');
    middle.append(node('b','',total?format(primary.value,'%'):'—'),node('span','',total?primary.label:'Geen gegevens'));
    dial.append(svg,middle);
    const keys=node('div','keys');
    items.forEach((v,i)=>keys.append(node('span','key c'+i,v.label+' '+format(v.value,'%'))));
    card.append(dial,keys);grid.append(card);
  }
  function summary(title,items,unit){
    const card=node('article'),top=node('div','top'),bar=node('div','bar');
    const total=items.reduce((sum,i)=>sum+i.value,0);
    top.append(node('h3','',title));
    if(title!=='Stage')top.append(node('strong','',format(total,unit)));
    card.append(top,bar);
    items.forEach(({label,value},i)=>{
      if(value){const chunk=node('i','c'+i);chunk.style.flexGrow=value;bar.append(chunk)}
      const row=node('div','row');
      row.append(node('span','key c'+i,label),node('b','',format(value,unit)));card.append(row);
    });
    grid.append(card);
  }
  function update(){
    const scope=document.querySelector('.content-wrapper .content,.l-flex-content .content')||document.querySelector('.content-wrapper');
    if(!scope)return;
    const data=titles.map(t=>source(scope,t));
    if(data.some(d=>!d)||new Set(data.map(d=>d.box)).size!==3){
      host.remove();root.classList.remove('et-legend-view');previous='';return;
    }
    const items=data.map(d=>d.items);
    const key=JSON.stringify(items);
    if(previous===key&&host.isConnected&&sources.every(n=>n.isConnected))return;
    const ratios=items[absent?2:1];
    if(ratios.length!==2)return;
    if(!absent){
      const presentFirst=(a,b)=>Number(/^aanwezig/i.test(b.label))-Number(/^aanwezig/i.test(a.label));
      ratios.sort(presentFirst);items[0].sort(presentFirst);
    }
    const anchor=[...scope.children].find(n=>n.contains(data[0].box));
    if(!anchor)return;
    sources.forEach(n=>n.removeAttribute('data-et-chart'));
    sources=data.map(d=>d.box);
    for(const n of sources)n.setAttribute('data-et-chart','');
    grid.replaceChildren();
    chart(ratios);
    if(absent){
      summary('Afwezige uren',items[1],' uur');
      summary('Absentiemeldingen',items[0],'');
    }else{
      summary('Lesuren',items[0],' uur');
      summary('Stage',items[2],' uur');
    }
    if(host.nextElementSibling!==anchor)anchor.before(host);
    previous=key;showOriginal(grid.hidden);
  }
  update();
  new MutationObserver(()=>{
    if(!pending){pending=true;requestAnimationFrame(()=>{pending=false;update()})}
  }).observe(document.body,{childList:true,subtree:true,characterData:true});
})();