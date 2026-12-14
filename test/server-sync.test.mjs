import { describe,it,expect,vi,afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { open,seal,runDue,runJob,serverAction } from "../calendar-server/src/sync.js";
const {DatabaseSync}=createRequire(import.meta.url)("node:sqlite");
const host="demo-rest.educus.nl";
const key=btoa("a".repeat(32));
const schema=readFileSync(new URL("../calendar-server/schema.sql",import.meta.url),"utf8");
async function fixture() {
  const db=new DatabaseSync(":memory:");
  db.exec(schema);
  const env={CALENDAR_KEY:key,EDUARTE_CLIENT_ID:"demo",EDUARTE_SCHOOLS:host,DB:{
    prepare(text){return {bind(...args){
      const stmt=db.prepare(text);
      return {first:()=>stmt.get(...args),all:()=>({results:stmt.all(...args)}),run:()=>({meta:stmt.run(...args)})};
    }}},
    batch:items=>items.map(stmt=>stmt.run())
  }};
  db.exec("INSERT INTO feeds VALUES('id','hash','[]',0,0)");
  db.prepare("INSERT INTO calendar_jobs(feed_id,host,secret,status,next_run) VALUES('id',?,?,'pending',0)")
    .run(host,await seal(env,'id',host,'old'));
  return {env,db,row:()=>db.prepare("SELECT * FROM calendar_jobs").get()};
}
afterEach(()=>vi.unstubAllGlobals());
describe("server sync",()=>{
  it("requires a configured school and a new authorization grant",async()=>{
    const {db,env,row}=await fixture();
    db.exec("DELETE FROM calendar_jobs");
    env.EDUARTE_REDIRECT_URI="https://"+"a".repeat(32)+".chromiumapp.org/calendar";
    const http=vi.fn(async()=>Response.json({refresh_token:"new",access_token:"short"}));
    vi.stubGlobal("fetch",http);
    const post=apiHost=>serverAction({method:"POST",json:async()=>({
      action:"connect",apiHost,code:"one-time",verifier:"v".repeat(64)
    })},env,"id",(body,status=200)=>({body,status}));
    expect((await post("demo-rest.educus.nl.other.example")).status).toBe(400);
    expect(http).not.toHaveBeenCalled();
    expect((await post(host)).status).toBe(200);
    expect(row().status).toBe("pending");
    expect(await open(env,"id",host,row().secret)).toBe("new");
    expect(http.mock.calls[0][1].body.get("grant_type")).toBe("authorization_code");
  });

  it("binds the encrypted grant to the feed",async()=>{
    const {env,row}=await fixture();
    await expect(open(env,"other",host,row().secret)).rejects.toThrow();
  });
  it("runs once without a browser, persists rotation and observes the two-hour interval",async()=>{
    const {env,row}=await fixture();
    const http=vi.fn(async url=>{
      if(url.includes("/oauth2/"))return Response.json({refresh_token:"rotated",access_token:"short"});
      if(url.includes("/account/me")) return Response.json({deelnemer:{links:[{rel:"self",id:12}]}});
      return Response.json([]);
    });
    vi.stubGlobal("fetch",http);
    const now=Date.now();
    await Promise.all([runDue(env),runDue(env)]);
    await runDue(env);
    expect(row().status).toBe("ok");
    expect(row().next_run).toBeGreaterThanOrEqual(now+7200000);
    expect(await open(env,'id',host,row().secret)).toBe("rotated");
    expect(http.mock.calls.filter(([url])=>url.includes("/oauth2/"))).toHaveLength(1);
  });
  it("keeps the new token and old events after a temporary school outage",async()=>{
    const {env,db,row}=await fixture();
    db.exec("UPDATE feeds SET events='[{}]'");
    vi.stubGlobal("fetch",async url=>url.includes("/oauth2/") ?
      Response.json({refresh_token:"rotated",access_token:"short"}):new Response("",{status:503}));
    await runDue(env);
    expect(row().status).toBe("retry");
    expect(await open(env,'id',host,row().secret)).toBe("rotated");
    expect(db.prepare("SELECT events FROM feeds").get().events).toBe("[{}]");
  });
  it("stops after invalid_grant and removes the key",async()=>{
    const {env,row}=await fixture();
    vi.stubGlobal("fetch",async()=>Response.json({error:"invalid_grant"},{status:400}));
    await runDue(env);
    expect(row()).toMatchObject({status:"expired",secret:null});
  });
  it("honours disconnect while a refresh is running",async()=>{
    const {env,row}=await fixture();
    vi.stubGlobal("fetch",async()=>{
      await serverAction({method:"DELETE"},env,"id",value=>value);
      return Response.json({refresh_token:"rotated",access_token:"short"});
    });
    await runJob(env,"id");
    expect(row()).toBeUndefined();
  });
  it("deletes jobs with their feed",async()=>{
    const {db,row}=await fixture();
    db.exec("DELETE FROM feeds");
    expect(row()).toBeUndefined();
  });
});
