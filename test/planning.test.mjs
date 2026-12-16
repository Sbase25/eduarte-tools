import { readFileSync } from "node:fs";
import { describe, expect, it, vi, afterEach } from "vitest";
import { JSDOM } from "jsdom";
import { chooseTrips, nsRequest } from "../calendar-server/src/ns.js";
const source=name=>readFileSync(new URL("../extension/"+name+".js",import.meta.url),"utf8");
let dom;
afterEach(()=>{dom?.window.close();vi.unstubAllGlobals()});

function attendance(counts,goal=90,hours=1){
  const cards=["Aanwezig","Geoorloofd afwezig","Ongeoorloofd afwezig","Niet geregistreerd"].map((name,i)=>
    '<div><h3>'+name+'</h3>Aantal lesuren '+counts[i]+' uur Aantal uren 0 uur</div>').join("");
  dom=new JSDOM('<main class="content-wrapper"><div class="content">'+cards+
    '<div class="student-absence--day"><div class="student-absence--course"><strong>Aanwezig</strong></div></div></div></main>',
    {url:"https://demo.educus.nl/presentie/presentie.overzicht",runScripts:"outside-only",pretendToBeVisual:true});
  dom.window.chrome={storage:{local:{get:(k,cb)=>cb({[k]:{percent:goal,hours}})}}};
  dom.window.eval(source("presence"));
  const root=dom.window.document.getElementById("et-presence").shadowRoot;
  return sel=>root.querySelector(sel);
}
describe("Aanwezigheidsdoel",()=>{
  it("uses registered periods only, including excused absence, and rounds down to whole lessons",()=>{
    const q=attendance([28,1,0,3],90,2);
    expect(q(".goal strong").textContent).toBe("Je kunt nog 1 les van 2 lesuren missen");
    expect(q(".chart").textContent).toBe("28 / 29");
    expect(q(".goal-basis").textContent).toContain("96,55%");
  });
  it("handles hitting the goal exactly",()=>{
    expect(attendance([9,0,1,0])(".goal strong").textContent).toContain("geen lesuur");
  });
  it("rounds required attendance up, including fractional periods",()=>{
    expect(attendance([8.5,0,1,0])(".goal strong").textContent).toContain("Nog 1 lesuur");
  });
  it("handles an impossible 100% recovery",()=>{
    expect(attendance([10,1,0,0],100)(".goal strong").textContent).toContain("niet meer haalbaar");
  });
  it("does not claim 100% with no recorded periods",()=>{
    expect(attendance([0,0,0,5])(".goal strong").textContent).toContain("Nog geen");
  });
});
describe("NS arrival planning",()=>{
  const now=Date.now(), time=n=>new Date(now+n*60000).toISOString();
  const trip=(from,to)=>({legs:[{origin:{plannedDateTime:time(from)},destination:{plannedDateTime:time(to)}}]});
  it("sorts usable trips and drops cancelled, late and missed trains",()=>{
    const late=trip(30,55);late.legs[0].destination.actualDateTime=time(61);
    const cancelled=trip(32,55);cancelled.legs[0].cancelled=true;
    const delayed=trip(25,49);delayed.legs[0].origin.actualDateTime=time(31);
    const list=chooseTrips([trip(-1,15),trip(18,50),cancelled,late,delayed,trip(42,65)],now+60*60000,now);
    expect(list.map(t=>t.boardBy)).toEqual([now+25*60000,now+18*60000]);
  });
  it("sends no request when the Worker is not configured",async()=>{
    vi.stubGlobal("fetch",vi.fn());
    const res=await nsRequest(new Request("https://test.invalid/api/ns/stations"),{},"/api/ns/stations");
    expect(res.status).toBe(503);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("sends only station codes and the deadline to the NS route planner",async()=>{
    const stations=[{land:"NL",code:"BD",namen:{lang:"Breda"}},{land:"NL",code:"TB",namen:{lang:"Tilburg"}}];
    vi.stubGlobal("fetch",vi.fn(async url=>Response.json(url.pathname.endsWith("/stations")?{payload:stations}:{trips:[trip(10,30)]})));
    const limiter={limit:async()=>({success:true})};
    const req=new Request("https://test.invalid/api/ns/trip",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({from:"BD",to:"TB",arriveBy:now+50*60000,subject:"private"})});
    const result=await nsRequest(req,{NS_API_KEY:"fake-key",NS_LIMIT:limiter,NS_TOTAL:limiter},"/api/ns/trip");
    expect((await result.json()).trips).toHaveLength(1);
    expect(Object.fromEntries(fetch.mock.calls[1][0].searchParams)).toEqual({fromStation:"BD",toStation:"TB",dateTime:time(50),searchForArrival:"true"});
  });
});
describe("NS without a subscription",()=>{
  it("plans for the first non-cancelled lesson and keeps the selected train local",async()=>{
    dom=new JSDOM("<main></main>",{url:"https://demo.educus.nl/agenda",runScripts:"outside-only",pretendToBeVisual:true});
    const w=dom.window;
    const route={live:false,fromName:"Utrecht Centraal",toName:"Tilburg",before:15,after:10};
    w.chrome={storage:{local:{get:(k,cb)=>cb({[k]:route})},onChanged:{addListener(){}}},runtime:{sendMessage:vi.fn()}};
    w.eval(source("travel"));
    w.EduarteTravel.mount(w.document.querySelector("main"),[{date:"2099-07-14",lessons:[{start:8,cancelled:true},{start:8.75}]}]);
    const q=s=>w.document.querySelector("#et-travel").shadowRoot.querySelector(s);
    const params=new URLSearchParams(q(".manual a").hash.slice(3));
    expect(params.get("tijd")).toBe("2099-07-14T08:35");
    expect(params.get("type")).toBe("aankomst");
    expect(params.get("vertrek")).toBe("Utrecht Centraal");
    q(".manual input").value="07:53";
    q(".manual input").oninput();
    expect(q(".manual strong").textContent).toBe("Vertrek thuis om 07:38");
    expect(w.chrome.runtime.sendMessage).not.toHaveBeenCalled();
  });
});

describe("Homework links",()=>{
  it("opens a local draft only for the clicked Teams link",async()=>{
    dom=new JSDOM("",{runScripts:"outside-only"});
    const w=dom.window;
    let click;
    const onEvent={addListener:vi.fn()};
    w.chrome={
      runtime:{onMessage:onEvent,onStartup:onEvent,onInstalled:onEvent,getURL:path=>"chrome-extension://test/"+path},
      tabs:{onRemoved:onEvent},windows:{create:vi.fn()},
      storage:{onChanged:onEvent,session:{set:vi.fn()}},
      contextMenus:{onClicked:{addListener:fn=>{const prev=click;click=prev?async info=>{await prev(info);await fn(info)}:fn}}}
    };
    w.eval(source("teams-link"));
    w.eval(source("background"));
    const data={menuItemId:"teams-homework",pageUrl:"https://teams.cloud.microsoft/",linkUrl:"https://teams.microsoft.com/l/entity/test"};
    await click({...data,pageUrl:"https://other.invalid/"});
    expect(w.chrome.windows.create).not.toHaveBeenCalled();
    await click(data);
    expect(Object.values(w.chrome.storage.session.set.mock.calls[0][0])).toEqual([data.linkUrl]);
    expect(w.chrome.windows.create.mock.calls[0][0].url).toMatch(/^chrome-extension:\/\/test\/homework.html#homework-[\da-f-]+$/);
  });
  it("accepts direct Teams links and rejects lookalikes, credentials and other protocols",()=>{
    dom=new JSDOM("",{runScripts:"outside-only"});
    dom.window.eval(source("teams-link"));
    const {parse}=dom.window.EduarteTeamsLink;
    const url="https://teams.cloud.microsoft/l/entity/example";
    expect(parse(url)).toBe(url);
    for(const bad of ["https://teams.microsoft.com.example.com","https://fake@teams.microsoft.com/l/test","file:///tmp/x",url+"#access_token=sample","javascript:void(0)"])expect(parse(bad)).toBeNull();
  });
});
