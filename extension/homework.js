(async()=>{
  const q=selector=>document.querySelector(selector);
  const draft=location.hash.slice(1);
  if(!/^homework-[a-f0-9-]{36}$/.test(draft))return;
  const {eduarteLanguage}=await chrome.storage.local.get("eduarteLanguage");
  const english=(eduarteLanguage||chrome.i18n.getUILanguage()).startsWith("en");
  document.documentElement.lang=english?"en":"nl";
  const t=(nl,en)=>english?en:nl;
  const url=EduarteTeamsLink.parse((await chrome.storage.session.get(draft))[draft]);
  await chrome.storage.session.remove(draft);
  const status=q('[role="status"]'),form=q("form");
  if(!url){
    status.textContent=t("Kies een directe link naar je Teams-opdracht.","Choose a direct link to your Teams assignment.");
    return;
  }
  q("h1").textContent=t("Huiswerk uit Teams","Homework from Teams");
  q("label span").textContent=t("Opdracht","Assignment");
  q("label + label span").textContent=t("Inleverdatum","Due date");
  q("form p").textContent=t("De link komt bij Deadlines in deze browser. Je verandert niets in Teams.","The link will appear under Deadlines in this browser. Teams stays unchanged.");
  const cancel=q("button"), save=q("button[type=submit]");
  cancel.textContent=t("Annuleren","Cancel");
  cancel.onclick=()=>window.close();
  save.textContent=t("Bewaar","Save");
  form.hidden=false;
  q("#assignment").focus();
  form.onsubmit=async e=>{
    e.preventDefault();
    const name=q("#assignment").value.trim(), date=q("#due").value;
    if(!name){q("#assignment").focus();return}
    if(save.disabled)return;
    save.disabled=true;
    try{
      const {eduarteStudyDeadlines:items=[]}=await chrome.storage.local.get("eduarteStudyDeadlines");
      const next=[...items.filter(item=>item.teamsUrl!==url || item.date!==date),{name,date,teamsUrl:url}];
      next.sort((a,b)=>a.date.localeCompare(b.date));
      await chrome.storage.local.set({eduarteStudyDeadlines:next});
      form.hidden=true;
      status.textContent=t("Opgeslagen bij Deadlines.","Saved to Deadlines.");
      setTimeout(()=>window.close(),900);
    }catch{
      status.textContent=t("Opslaan mislukt. Probeer opnieuw.","Could not save. Try again.");
      save.disabled=false;
    }
  };
})();
