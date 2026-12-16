// GradeCalculatorPane, adapted 2026-12-14 from Study Tools by Quinten Althues.
// Source: src/scripts/grades/calculator.js in Study-Tools-main (1).zip.
// SPDX-License-Identifier: AGPL-3.0-only
// Eduarte port: local grade columns, shadow DOM controls and keyboard chart.
(() => {
  const nl=(n,d=1,limit=d)=>n.toLocaleString('nl-NL',{minimumFractionDigits:d,maximumFractionDigits:limit});
  const number=input=>input.value.trim()===''?NaN:Number(input.value.trim().replace(',','.'));
  const calculateMedian=values=>{
    const sorted=values.slice().sort((a,b)=>a-b),mid=Math.floor(values.length/2);
    return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2;
  };
  function element(tag,text,cls){
    const e=document.createElement(tag);e.className=cls||'';
    if(text!=null)e.textContent=text;
    return e;
  }
  class GradeCalculatorPane {
    selectedGrades = [];
    futureWeight = null;
    isVisible = false;
    constructor(shadow,options){
      this.shadow=shadow;
      Object.assign(this,options);
      this.q=selector=>shadow.querySelector(selector);
      const q=this.q;
      const pane=this.element=element('section');
      pane.id='st-grade-calculator-pane';
      pane.setAttribute('role','dialog');
      pane.setAttribute('aria-label','Cijfercalculator');
      pane.hidden=true;
      pane.innerHTML=`
        <style>#st-grade-calculator-pane{
  --cc-soft:color-mix(in srgb,var(--et-ink) 4%,var(--et-paper));
  --cc-grid:color-mix(in srgb,var(--et-ink) 7%,transparent);
  --cc-pad:clamp(16px,1.5vw,24px);
  position:absolute;z-index:5;inset:0 0 0 auto;width:var(--panel-width);
  display:flex;flex-direction:column;background:var(--et-paper);color:var(--et-ink);
  box-shadow:-4px 0 16px #081e2110,-1px 0 0 var(--line);font-size:14px;line-height:1.42;
  font-variant-numeric:tabular-nums;overflow:hidden
}
#st-grade-calculator-pane [hidden],#st-grade-calculator-pane[hidden]{display:none!important}
.st-head,.entry,.entry button,.add-line,#st-form,.st-fields,.st-fields label,.ends{display:flex;align-items:center;gap:8px}
.st-head{padding:16px var(--cc-pad) 8px;gap:3px;flex:none}
.st-head h2{flex:1;font-size:clamp(16px,1.22vw,19px);font-weight:655;letter-spacing:-.02em}
#st-grade-calculator-pane .icon{display:grid;place-items:center;flex:none;border-radius:12px;width:32px;height:32px}
#st-grade-calculator-pane .icon:hover,#st-grade-calculator-pane .icon[aria-expanded=true]{background:var(--et-tonal);color:var(--et-action)}
.icon svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round}
#st-plus svg{width:24px;height:24px}
#st-close{color:var(--faded)}
#st-contents{min-height:0;flex:1;display:flex;flex-direction:column;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:0 var(--cc-pad) var(--cc-pad)}
#st-grade-calculator-pane .tonal{padding:0 12px;min-height:36px;border-radius:12px;background:var(--et-tonal);color:var(--et-action);font-weight:630;white-space:nowrap}
#st-grade-calculator-pane .tonal:not(:disabled):hover{background:var(--et-action);color:var(--et-action-ink)}
#st-grade-calculator-pane button:disabled{opacity:.55;cursor:default}
#st-grade-calculator-pane input:not([type=range]),#st-course{color:inherit;background:var(--cc-soft);padding:6px 10px;min-width:0;border:1px solid var(--line);border-radius:10px;width:100%;font-size:14px;font-weight:580;height:36px;font-variant-numeric:tabular-nums}
#st-course{flex:1;text-overflow:ellipsis}
#st-course option{background:var(--et-paper)}
#st-contents>*{flex-shrink:0}
.add-line{margin:8px 0 14px}
#st-form{flex-wrap:wrap;align-items:flex-end;margin-bottom:16px}
#st-form p{width:100%;margin:0;color:var(--warn)}
#st-form label{min-width:0;flex:1;font-size:12px;color:var(--faded)}
#st-form label input{margin-top:4px;color:var(--et-ink)}
#st-hint{margin:6px 0 12px;color:var(--faded)}
#st-note{line-height:1.5;margin:8px 0}
#st-contents .added-list{flex:1 0 auto;min-height:min-content}
.entry{gap:4px;min-height:30px;font-size:13px}
.entry b{font-weight:620;font-size:14px}
.entry button{gap:6px;min-height:28px;flex:1;min-width:0;text-align:left}
.entry button span{overflow-wrap:anywhere;flex:1}
.entry button svg{flex:none;width:15px;height:15px;color:var(--faded);stroke:currentColor;stroke-width:1.7;opacity:0}
.entry button:is(:hover,:focus-visible){color:var(--warn)}
.entry button:is(:hover,:focus-visible) svg{opacity:1}
@media(hover:none){.entry button svg{opacity:1}}
.entry label{display:flex;align-items:center;gap:0;color:var(--faded);white-space:nowrap}
#st-grade-calculator-pane .entry input:not([type=range]){padding:1px 2px;text-align:center;width:calc(var(--digits,1)*1ch + 6px);height:24px;font-size:13px;font-weight:500;border-color:transparent;border-radius:5px;background:transparent}
#st-grade-calculator-pane .entry input:is(:focus,:hover){border-color:var(--line);background:var(--cc-soft)}
#st-clear{align-self:flex-end;font-size:12px;color:var(--et-action);font-weight:600;min-height:30px;margin:6px 0}
#st-clear:hover{text-decoration:underline}
#st-body{margin-top:auto}
.metrics{display:grid;grid-template-columns:1.85fr 1fr 1fr;gap:6px;padding:clamp(12px,2.1vh,22px) 0;border-block:1px solid var(--line)}
.metrics div{display:flex;flex-direction:column;justify-content:space-between;font-size:clamp(12px,.94vw,14px);color:var(--faded)}
.metrics b{display:block;color:var(--et-ink);font:665 clamp(20px,1.55vw,25px)/1.25 var(--display,system-ui);letter-spacing:-.025em;margin-top:3px;overflow-wrap:anywhere}
.st-fields{padding:12px 0;border-bottom:1px solid var(--line);gap:12px}
.st-fields label{flex:1;align-items:flex-start;flex-direction:column;gap:5px;color:var(--faded);font-size:13px}
#st-grade-calculator-pane .st-fields input:not([type=range]){color:var(--et-ink);font-size:16px}
#st-grade-calculator-pane input::placeholder{color:var(--faded);font-weight:500}
.st-advice{margin:clamp(12px,1.9vh,20px) 0;font-size:14px;line-height:1.45;text-wrap:pretty}
.st-advice b{font-weight:700}
.st-linear-line-chart{
  position:relative;height:clamp(124px,20dvh,230px);
  border:1px solid var(--line);border-radius:12px;overflow:hidden;color:var(--et-action);
  background:linear-gradient(to right,var(--cc-grid) 1px,transparent 1px) center left / 11.11111% 100%,
    linear-gradient(to top,var(--cc-grid) 1px,transparent 1px) bottom left / 100% 11.11111%,var(--et-paper)
}
.st-linear-line-chart::before,.st-linear-line-chart::after{
  content:"";position:absolute;inset:auto 0 0 0;height:var(--target-height);background:color-mix(in srgb,var(--warn) 6%,transparent)
}
.st-linear-line-chart::after{width:var(--needed-width);height:100%}
.st-linear-line-chart svg{position:absolute;inset:0;width:100%;height:100%;z-index:1}
#st-dot{position:absolute;left:var(--x);bottom:var(--y);width:10px;height:10px;background:currentColor;border-radius:50%;transform:translate(-50%,50%);z-index:2}
.st-linear-line-chart output{position:absolute;z-index:2;left:clamp(54px,var(--x),100% - 54px);bottom:clamp(6px,calc(var(--y) + 10px),100% - 32px);transform:translateX(-50%);font-weight:635;white-space:nowrap;padding:3px 7px;border-radius:6px;background:var(--et-paper)}
#st-range{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:crosshair;margin:0;z-index:3}
.st-linear-line-chart:focus-within{outline:2px solid var(--et-action);outline-offset:2px}
.ends{justify-content:space-between;font-size:11px;color:var(--faded);margin-top:3px}
@media(min-width:851px){
  #st-contents .added-list{flex:1 1 auto;min-height:96px;overflow:auto;scrollbar-width:thin}
}
@media(min-width:851px) and (max-height:820px){
  .st-head{padding-block:9px 5px}
  .entry{min-height:26px}
  .metrics,.st-fields{padding-block:9px}
  .st-advice{margin:10px 0}
  .st-linear-line-chart{height:clamp(100px,16vh,135px)}
  #st-clear{margin:2px 0}
}
@media(max-width:850px){
  #st-grade-calculator-pane{inset:auto 0 0;height:var(--mobile-panel);width:100%;box-shadow:0 -4px 14px #081e211a,0 -1px 0 var(--line)}
  .st-head{padding-block:7px 4px}
  .metrics{padding-block:8px}
  .st-fields{padding-block:8px}
}
@media(prefers-reduced-motion:no-preference){
  :host-context(.et-motion) #st-grade-calculator-pane{animation:st-pane-in .18s cubic-bezier(.16,1,.3,1)}
  @keyframes st-pane-in{from{transform:translateX(100%);box-shadow:none}}
  @media(max-width:850px){:host-context(.et-motion) #st-grade-calculator-pane{animation-name:st-sheet-in}}
  @keyframes st-sheet-in{from{transform:translateY(100%)}}
}</style>
        <div class="st-head">
          <h2 id="st-count"></h2>
          <button type="button" class="icon" id="st-plus" aria-label="Cijfer of vak toevoegen" title="Cijfer of vak toevoegen" aria-controls="st-form" aria-expanded="false">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h18M12 3v18"/></svg>
          </button>
          <button type="button" class="icon" id="st-close" aria-label="Sluiten" title="Sluiten (Esc)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
          </button>
        </div>
        <div id="st-contents">
          <p id="st-hint">Klik op cijfers in de tabel of laad een heel vak. Met + voeg je zelf een cijfer toe.</p>
          <div class="add-line">
            <select id="st-course" aria-label="Kies een vak"></select>
            <button type="button" id="st-pick" class="tonal">Vak laden</button>
          </div>
          <form id="st-form" hidden>
            <label>Cijfer<input required inputmode="decimal" id="st-value" placeholder="7,5"></label>
            <label>Weging<input required inputmode="decimal" id="st-weight" value="1"></label>
            <button class="tonal">Voeg toe</button>
            <p role="alert" hidden></p>
          </form>
          <div class="added-list"></div>
          <small id="st-note">Zonder weging telt een cijfer 1×. Klik op de weging om die aan te passen.</small>
          <button id="st-clear">Wis alles</button>
          <div id="st-body" hidden>
            <div class="metrics">
              <div>Gewogen gemiddelde<b id="st-avg"></b></div>
              <div>Mediaan<b id="st-med"></b></div>
              <div>Gewicht<b id="st-sum"></b></div>
            </div>
            <div class="st-fields">
              <label>Doelgemiddelde<input id="st-target" inputmode="decimal"></label>
              <label>Volgende weging<input id="st-future" inputmode="decimal"></label>
            </div>
            <p class="st-advice" role="status"></p>
            <div id="st-prediction">
              <div class="st-linear-line-chart">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <path id="st-line" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
                </svg>
                <span id="st-dot"></span>
                <output for="st-range"></output>
                <input type="range" id="st-range" step=".1" aria-label="Probeer een volgend cijfer">
              </div>
              <div class="ends"><span></span><span>Volgend cijfer</span><span></span></div>
            </div>
          </div>
        </div>`;
      q('.sheet').append(pane);
      q('#st-target').value=nl(this.threshold,1,2);
      q('#st-range').min=this.min;
      q('#st-range').max=this.max;
      q('#st-range').value=this.threshold;
      q('.ends span').textContent=this.min;
      q('.ends span:last-child').textContent=this.max;
      window.matchMedia?.('(max-width:850px)').addEventListener('change',()=>this.sync());
      q('#st-close').onclick=()=>this.hide();
      q('#st-clear').onclick=()=>{this.selectedGrades=[];this.redraw()};
      q('#st-future').oninput=q('#st-target').oninput=()=>this.predict?.();
      q('#st-course').onchange=()=>{q('#st-pick').disabled=!q('#st-course').value};
      q('#st-pick').onclick=()=>{
        const grades=this.grades.filter(g=>g.subject===q('#st-course').value);
        if(!grades.length)return;
        this.selectedGrades=[];
        if(!q('#st-form').hidden)q('#st-plus').click();
        this.toggleMultipleGrades(grades);
      };
      q('#st-plus').onclick=()=>{
        const form=q('#st-form');
        form.hidden=!form.hidden;
        q('.add-line').hidden=form.hidden&&!!this.selectedGrades.length;
        q('#st-contents').scrollTop=0;
        q('#st-plus').setAttribute('aria-expanded',!form.hidden);
        if(!form.hidden)q('#st-value').focus({preventScroll:true});
      };
      q('#st-form').onsubmit=event=>{
        event.preventDefault();
        const gradeValue=number(q('#st-value')), weightValue=number(q('#st-weight'));
        const error=q('#st-form p');
        if(!Number.isFinite(gradeValue)||gradeValue<this.min||gradeValue>this.max||!Number.isFinite(weightValue)||weightValue<=0){
          error.hidden=false;error.textContent='Vul een cijfer van '+this.min+' tot '+this.max+' en een positieve weging in.';return;
        }
        error.hidden=true;
        this.selectedGrades.push({id:'custom-grade-'+crypto.randomUUID(),result:gradeValue,weight:weightValue,column:null,title:null,index:Infinity});
        q('#st-form').reset();
        q('#st-plus').click();
        this.redraw();
        q('#st-plus').focus();
      };
      shadow.addEventListener('keydown',e=>{
        if(e.key==='Escape'&&this.isVisible){e.preventDefault();this.hide()}
      });
    }
    show(focus=false){
      const opening=!this.isVisible;
      this.isVisible=true;
      this.element.hidden=false;
      this.q('main').classList.add('st-cc-open');
      this.redraw();
      if(opening)this.q('#st-contents').scrollTop=0;
      const focused=this.shadow.activeElement;
      if(window.innerWidth<=850&&focused?.classList.contains('score')){
        const overlap=focused.getBoundingClientRect().bottom-this.element.offsetTop-this.q('.sheet').getBoundingClientRect().top;
        if(overlap>0)this.q('.layout').scrollTop+=overlap+12;
      }
      if(focus)this.q(this.selectedGrades.length?'#st-plus':'#st-course').focus({preventScroll:true});
    }
    hide(){
      this.isVisible=false;
      this.element.hidden=true;
      this.q('main').classList.remove('st-cc-open');
      this.sync();
      this.q('#calculator').focus({preventScroll:true});
    }
    sync(){
      const selected=new Set(this.selectedGrades.map(g=>g.id));
      for(const b of this.shadow.querySelectorAll('button[data-key]')){
        const on=this.isVisible&&selected.has(b.dataset.key);
        b.setAttribute('aria-pressed',String(on));
        b.classList.toggle('st-grade-calculator-selected',on);
      }
      this.q('aside').inert=this.isVisible&&window.innerWidth>850;
      this.q('#calculator').setAttribute('aria-expanded',String(this.isVisible));
      this.q('#calculator .badge').textContent=selected.size||'';
    }
    setGrades(marks){
      this.grades=marks.filter(m=>m.numeric);
      const map=new Map(this.grades.map(m=>[m.key,m]));
      this.selectedGrades=this.selectedGrades.filter(g=>!g.column||map.has(g.id));
      for(const g of this.selectedGrades)if(g.column)g.weight=map.get(g.id).weight;
      const select=this.q('#st-course'),old=select.value;
      select.replaceChildren(new Option('Kies een vak',''));
      for(const subject of new Set(this.grades.map(m=>m.subject)))select.add(new Option(subject,subject));
      select.value=old;
      if(select.selectedIndex<0)select.selectedIndex=0;
      select.onchange();
      this.redraw();
    }
    toggleGrade(grade,force){
      if((this.selectedGrades.some(g=>g.id===grade.key)||force===false)&&force!==true){
        this.selectedGrades=this.selectedGrades.filter(g=>g.id!==grade.key);
      }else if(grade.numeric&&!this.selectedGrades.some(g=>g.id===grade.key)){
        this.selectedGrades.push({id:grade.key,result:grade.result,weight:grade.weight,column:grade.subject,title:grade.description,index:this.grades.indexOf(grade)});
      }
    }
    toggleMultipleGrades(grades){
      const someAlreadySelected=grades.some(grade=>this.selectedGrades.some(g=>g.id===grade.key));
      for(const grade of grades)this.toggleGrade(grade,!someAlreadySelected);
      this.show();
    }
    redraw(){
      const q=this.q;
      this.sync();
      if(!this.isVisible)return;
      const list=q('.added-list');
      list.replaceChildren();
      const oneCourse=new Set(this.selectedGrades.map(g=>g.column)).size===1;
      for(const g of this.selectedGrades.sort((a,b)=>a.index-b.index)){
        const line=element('div',null,'entry');
        const remove=element('button');
        const title=g.column?[g.column,g.title].filter(Boolean).join(' · '):'Zelf toegevoegd';
        const value=element('b',nl(g.result,1,2));
        remove.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>';
        remove.prepend(element('span','— '+(oneCourse&&g.title&&!/^Toets [0-9]+$/.test(g.title)?g.title:title)));
        remove.title='Verwijder '+title;
        remove.setAttribute('aria-label','Verwijder '+title+' '+nl(g.result,1,2));
        remove.onclick=()=>{this.selectedGrades=this.selectedGrades.filter(other=>other.id!==g.id);this.redraw()};
        const weight=element('input');
        weight.inputMode='decimal';weight.value=nl(g.weight,0,3);
        const weightLabel=element('label');
        weightLabel.title='Weging aanpassen';
        weightLabel.append('(',weight,'×)');
        weight.setAttribute('aria-label','Weging '+title);
        weight.oninput=()=>weight.style.setProperty('--digits',Math.max(1,Math.min(6,weight.value.length)));
        weight.oninput();
        weight.onchange=()=>{
          const n=number(weight);
          if(n>0&&Number.isFinite(n)){
            g.weight=n;
            const source=this.grades.find(m=>m.key===g.id);
            if(source){source.weight=n;this.updateWeight(source)}
          }
          weight.value=nl(g.weight,0,3);weight.oninput();
          this.calculate();
        };
        line.append(value,weightLabel,remove);list.append(line);
      }
      q('#st-count').textContent='Cijfers in berekening ('+this.selectedGrades.length+')';
      q('#st-hint').hidden=!!this.selectedGrades.length;
      q('.add-line').hidden=q('#st-form').hidden&&!!this.selectedGrades.length;
      q('#st-note').hidden=!this.grades.some(g=>g.unknown&&this.selectedGrades.some(selected=>selected.id===g.key));
      q('#st-clear').hidden=q('#st-body').hidden=!this.selectedGrades.length;
      this.calculate();
    }
    calculate(){
      if(!this.selectedGrades.length)return;
      const q=this.q;
      const N = this.selectedGrades.length;
        const totalWeight = this.selectedGrades.reduce((sum, grade) => sum + grade.weight, 0);
        const weightedTotal = this.selectedGrades.reduce((sum, grade) => sum + (grade.result * grade.weight), 0);
        const unweightedTotal = this.selectedGrades.reduce((sum, grade) => sum + grade.result, 0);
        const weightedAverage = totalWeight > 0 ? weightedTotal / totalWeight : 0;
        const unweightedAverage = N > 0 ? unweightedTotal / N : 0;
        const median = calculateMedian(this.selectedGrades.map(item => item.result))
      q('#st-avg').textContent=nl(weightedAverage,2);
      q('#st-avg').title='Ongewogen gemiddelde '+nl(unweightedAverage,2);
      q('#st-med').textContent=nl(median);
      q('#st-med').title=nl(median,1,3);
      q('#st-sum').textContent=nl(totalWeight,0,3)+'×';
      const suggested=Math.round(calculateMedian(this.selectedGrades.map(item=>item.weight)))||1;
      q('#st-future').placeholder=suggested+'×';
      this.predict=()=>{
        const target=number(q('#st-target'));
        this.futureWeight=q('#st-future').value.trim()?number(q('#st-future')):null;
        const newWeight=this.futureWeight??suggested;
        const valid=Number.isFinite(target)&&target>=this.min&&target<=this.max&&Number.isFinite(newWeight)&&newWeight>0;
        q('#st-prediction').hidden=!valid;
        if(!valid){q('.st-advice').textContent='Controleer je doel en de weging.';return}
        this.drawPredictionSection(weightedTotal,totalWeight,target,newWeight);
      };
      this.predict();
    }
    drawPredictionSection(weightedTotal,totalWeight,target,newWeight){
      const q=this.q;
      const x = (target * (totalWeight + newWeight) - weightedTotal) / newWeight;
      const slope = newWeight / (totalWeight + newWeight);
      const intercept = weightedTotal / (totalWeight + newWeight);
      const avg=n=>slope*n+intercept;
      const needed=Math.ceil(x*10-1e-10)/10;
      const advice=q('.st-advice');
      if(needed>this.max)advice.textContent='Niet haalbaar met één toets. Met een '+nl(this.max)+' kom je op '+nl(avg(this.max),2)+'.';
      else if(needed<=this.min)advice.textContent='Met een '+nl(this.min)+' blijf je op of boven je doel.';
      else advice.replaceChildren('Haal minimaal een ',element('b',nl(needed)),' die '+nl(newWeight,0,3)+'× meetelt voor een gemiddelde van '+nl(target,1,2)+'.');
      const range=q('#st-range'),chart=q('.st-linear-line-chart');
      const span=this.max-this.min||1;
      const percent=value=>Math.max(0,Math.min(100,100*(value-this.min)/span));
      chart.style.setProperty('--target-height',percent(target)+'%');
      chart.style.setProperty('--needed-width',percent(x)+'%');
      chart.style.backgroundSize=100/span+'% 100%, 100% '+100/span+'%, auto';
      const y=value=>100-percent(avg(value));
      q('#st-line').setAttribute('d','M0 '+y(this.min)+' L100 '+y(this.max));
      range.oninput=()=>{
        const value=Number(range.value);
        chart.style.setProperty('--x',percent(value)+'%');
        chart.style.setProperty('--y',percent(avg(value))+'%');
        q('output').textContent=nl(value)+' → '+nl(avg(value),2);
        range.setAttribute('aria-valuetext',nl(value)+' geeft gemiddeld '+nl(avg(value),2));
      };
      range.onpointermove=e=>{
        if(e.pointerType!=='mouse'||e.buttons)return;
        const rect=range.getBoundingClientRect();
        range.value=this.min+span*(e.clientX-rect.left)/rect.width;
        range.oninput();
      };
      range.oninput();
    }
  }
  globalThis.EduarteStudyPane=GradeCalculatorPane;
})();