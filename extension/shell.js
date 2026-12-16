// Keep Eduarte's original links (including the Wicket logout handler).
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('et-studio')) return;
  const route = root.dataset.etRoute;
  const glyphs = {
    home:'M3 10 12 3l9 7v9a2 2 0 0 1-2 2h-4v-7H9v7H5a2 2 0 0 1-2-2Z',
    agenda:'M6 5h12q3 0 3 3v10q0 3-3 3H6q-3 0-3-3V8q0-3 3-3M7 3v4m10-4v4M3 10h18M8 15h3',
    presentie:'M21 12a9 9 0 1 1-9-9h2M8 11l4 4 9-10',
    stage:'M6 7h12q3 0 3 3v7q0 3-3 3H6q-3 0-3-3v-7q0-3 3-3M9 7V5q0-2 2-2h2q2 0 2 2v2M3 12q9 4 18 0M12 13v3',
    studie:'M2 9l10-5 10 5-10 5ZM6 11v6q6 5 12 0v-6m4-2v7',
    studiewijzer:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
    werklijst:'M8 5H6q-2 0-2 2v12q0 2 2 2h12q2 0 2-2V7q0-2-2-2h-2M9 3h6v4H9ZM8 14l3 3 5-6',
    resultaten:'M3 20h18M5 16v-5m7 5V4m7 12V8',
    account:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-6 8-6t8 6',
    logout:'M10 4H6q-2 0-2 2v12q0 2 2 2h4M10 12h11m-5-5 5 5-5 5',
    documenten:'M3 7q0-2 2-2h5l2 3h7q2 0 2 2v8q0 2-2 2H5q-2 0-2-2Z'
  };
  function icon(path) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('class','et-symbol');
    const p=document.createElementNS(svg.namespaceURI,'path');
    p.setAttribute('d',path);
    svg.append(p);
    return svg;
  }
  const compact = str => str.replace(/\s+/g,' ').trim();
  // Collapsed rail: icons only. Stored per portal so the page never flashes wide first.
  const collapseKey='et-nav-collapsed';
  const english=()=>!!globalThis.EduarteLocale?.english;
  function setCollapsed(on){
    root.classList.toggle('et-nav-collapsed',on);
    try{on?localStorage.setItem(collapseKey,'1'):localStorage.removeItem(collapseKey)}catch{}
    const toggle=document.querySelector('.et-nav-toggle');
    if(toggle){
      const label=on?(english()?'Expand menu':'Menu uitklappen'):(english()?'Collapse menu':'Menu inklappen');
      toggle.setAttribute('aria-expanded',String(!on));
      toggle.setAttribute('aria-label',label);
      toggle.title=label;
    }
    for(const a of document.querySelectorAll('nav.navigation--student :is(.navigation-items--main,.navigation-footer ul)>li>a')){
      if(on)a.title=compact(a.textContent);else a.removeAttribute('title');
    }
  }
  try{root.classList.toggle('et-nav-collapsed',localStorage.getItem(collapseKey)==='1')}catch{}
  function collapseToggle(nav){
    const header=nav.querySelector('.navigation-header');
    if(!header||header.querySelector('.et-nav-toggle'))return;
    const toggle=document.createElement('button');
    toggle.type='button';
    toggle.className='et-nav-toggle';
    toggle.append(icon('M4 5h16v14H4ZM9 5v14M15 10l-2 2 2 2'));
    toggle.addEventListener('click',()=>setCollapsed(!root.classList.contains('et-nav-collapsed')));
    header.append(toggle);
    setCollapsed(root.classList.contains('et-nav-collapsed'));
    globalThis.EduarteLocale?.ready.then(()=>setCollapsed(root.classList.contains('et-nav-collapsed')));
  }
  function navigation(){
    const nav=document.querySelector('nav.navigation--student');
    if(!nav)return;
    const logo=nav.querySelector('.navigation-header--logo a')||nav.querySelector('.navigation-header--logo');
    if(logo&&!logo.querySelector('.et-wordmark')){
      const word=document.createElement('span');
      word.className='et-wordmark';
      word.append(icon('M3 5q6-1 9 3 3-4 9-3v13q-6-1-9 3-3-4-9-3ZM12 8v13M6 9l3 1m6 0 3-1'), 'Eduarte');
      logo.prepend(word);
    }
    collapseToggle(nav);
    const current=['alleresultaten','studievoortgang'].includes(route)?'resultaten':
      ['personalia','school','algemeneinformatie'].includes(route)?'account':route;
    const links=[...nav.querySelectorAll('.navigation-items--main>li>a,.navigation-footer ul>li>a')];
    let match;
    for(const a of links){
      const text=compact(a.textContent).toLowerCase();
      const page=/uitloggen|afmelden|sign out/.test(text)?'logout':/profiel|profile/.test(text)?'account':(a.pathname?.split('/')[1]||'home');
      // Wait for the stored language choice; before it loads, `english` only reflects the browser UI language.
      globalThis.EduarteLocale?.ready.then(()=>{
        if(!globalThis.EduarteLocale.english)return;
        globalThis.EduarteLocale.localize(a);
        for(const span of a.querySelectorAll('span'))globalThis.EduarteLocale.localize(span);
      });
      if(!a.querySelector('.et-symbol')&&glyphs[page]){
        a.prepend(icon(glyphs[page]));
        a.classList.add('et-has-symbol');
      }
      if(page===current && page!=='logout' && (page!=='home'||text==='home')) match=a;
    }
    match ||= links.find(a=>a.matches('[aria-current=page],.is-selected')||a.parentElement.matches('.is-selected,.active,.is-active'));
    for(const a of links) a.classList.toggle('et-current',a===match);
  }
  // Page titles depend on the stored language, so wait until it has loaded (a few ms).
  let localeReady=!globalThis.EduarteLocale;
  globalThis.EduarteLocale?.ready.then(()=>{localeReady=true;page()});
  function page(){
    if(!localeReady)return;
    const header=document.querySelector('header.header');
    const heading=header?.querySelector('.header-toolbar h1');
    const pageTitle=globalThis.EduarteLocale?.english&&route==='presentie'?'Attendance':{'/presentie/presentie.overzicht':'Aanwezigheid','/presentie/absentie':'Aanwezigheid','/presentie/presentie':'Aanwezigheid','/presentie/verlof':'Aanwezigheid'}[location.pathname];
    globalThis.EduarteLocale?.ready.then(()=>{
      if(!globalThis.EduarteLocale.english)return;
      for(const ctrl of document.querySelectorAll("header.header .header-tabs a,.agenda-filter .popover-tabs a,header.header .header-toolbar h1"))globalThis.EduarteLocale.localize(ctrl);
    });
    const crumb=heading?.querySelector('a');
    const activeTab=header?.querySelector('.header-tabs li.is-selected>a');
    if(activeTab&&!activeTab.hasAttribute('aria-current')){
      activeTab.setAttribute('aria-current','page');
      const list=activeTab.closest('ul');
      if(list && list.scrollWidth>list.clientWidth){
        const bounds=activeTab.getBoundingClientRect(), box=list.getBoundingClientRect();
        if(bounds.right>box.right || bounds.left<box.left) list.scrollLeft+=bounds.left-box.left-12;
      }
    }
    if(route==='studie' && heading){
      for(const node of heading.childNodes){
        if(node.nodeType!==Node.TEXT_NODE || !/^\s*(Studie\s*)?\//i.test(node.data))continue;
        const spaced=node.data.replace(/\s*\/\s*/, '  /  ');
        if(node.data!==spaced)node.data=spaced;
      }
    }
    if(heading&&pageTitle&&crumb&&!heading.classList.contains('et-has-crumb')){
      heading.classList.add('et-has-crumb');
      crumb.textContent=pageTitle;
      crumb.setAttribute('aria-label',pageTitle);
      heading.replaceChildren(crumb);
    }
    if(heading&&pageTitle&&!heading.querySelector('a,button,input')&&!heading.classList.contains('et-clean-title')){
      heading.dataset.title=pageTitle;heading.classList.add('et-clean-title');
      heading.setAttribute('aria-label',pageTitle);
    }
    for(const action of header?.querySelectorAll('.header-toolbar a,.header-toolbar button')||[]){
      if(/^(?:absentie|afwezigheid|verlof)\s+(?:toevoegen|aanvragen|melden)/i.test(compact(action.textContent)))action.classList.add('et-primary-action');
    }
    const content=document.querySelector('.content-wrapper .content,.l-flex-content .content');
    if(!content)return;
    const leave=location.pathname==='/presentie/verlof';
    if(route==='stage'||route==='studiewijzer'||leave){
      const prior=content.querySelector('.et-no-items');
      const body=content.querySelector('table tbody');
      const empty=route==='stage'||leave
        ? !compact(content.textContent.replace(prior?.textContent||'',''))&&!content.querySelector('button,a,input,iframe,canvas,form,[aria-busy=true],img')
        : body&&!compact(body.textContent)&&!body.querySelector('input,button,a,img');
      if(empty&&!prior){
        const msg=document.createElement('section');
        msg.className='et-no-items';
        const title=document.createElement('h2');
        title.textContent=leave?'Geen verlofaanvragen in dit overzicht':route==='stage'?'Geen stages in dit overzicht':'Geen studiewijzers gevonden';
        msg.append(icon(glyphs[route]||glyphs.agenda),title);
        if(leave)msg.append('Via Verlof aanvragen kun je een nieuwe aanvraag starten.');
        if(route==='studiewijzer')msg.append('Controleer je filters of probeer het later opnieuw.');
        content.append(msg);
      }else if(!empty)prior?.remove();
    }
    if(route==='werklijst'){
      const table=content.querySelector('table');
      if(!table)return;
      const column=[...table.querySelectorAll('thead th')].find(th=>compact(th.textContent).toLowerCase()==='status')?.cellIndex;
      if(column==null)return;
      const rows=[...table.querySelectorAll('tbody tr')].filter(row=>row.cells.length>column&&row.cells[column].textContent.trim());
      const states=[...new Set(rows.map(r=>compact(r.cells[column].textContent).toLowerCase()))];
      if(!states.length||states.length>8)return;
      let bar=content.querySelector('.et-work-filter');
      const old=bar?.querySelector('[aria-pressed=true]')?.dataset.state||'';
      const key=JSON.stringify(states.map(state=>[state,rows.filter(r=>compact(r.cells[column].textContent).toLowerCase()===state).length]));
      rows.forEach(row=>row.cells[column].dataset.etStatus=compact(row.cells[column].textContent).toLowerCase());
      if(bar?.dataset.key===key&&bar.etRows?.every((row,i)=>rows[i]===row)){rows.forEach(r=>r.toggleAttribute('data-et-filtered',!!old&&r.cells[column].dataset.etStatus!==old));return}
      if(!bar){
        bar=document.createElement('div');bar.className='et-work-filter';table.before(bar);
      }
      bar.dataset.key=key;bar.etRows=rows;
      bar.replaceChildren();
      function filter(value){
        rows.forEach(row=>row.toggleAttribute('data-et-filtered',!!value&&row.cells[column].dataset.etStatus!==value));
        for(const b of bar.children)b.setAttribute('aria-pressed',b.dataset.state===value);
      }
      for(const value of ['',...states]){
        const b=document.createElement('button');b.type='button';b.dataset.state=value;
        b.textContent=(value?value[0].toUpperCase()+value.slice(1):'Alle')+' · '+rows.filter(row=>!value||row.cells[column].dataset.etStatus===value).length;
        b.onclick=()=>filter(value);bar.append(b);
      }
      filter(states.includes(old)?old:'');
    }
  }
  navigation();
  page();
  let queued=false;
  new MutationObserver(records=>{
    if(queued||!records.some(r=>r.target.parentElement?.closest('nav.navigation--student, .l-flex-content, .l-container')||r.target.matches?.('body,.l-container')))return;
    queued=true;
    requestAnimationFrame(()=>{queued=false;navigation();page()});
  }).observe(document.body,{subtree:true,childList:true});
})();