// Only accept direct, user-selected Teams links. No access to Teams pages or browser sessions.
(() => {
  const hosts=["teams.microsoft.com","teams.cloud.microsoft","teams.live.com"];
  function parse(value){
    if(typeof value!=="string" || !value || value.length>4096)return null;
    try{
      const url=new URL(value);
      if(url.protocol!=="https:" || url.username || url.password || url.port || !hosts.includes(url.hostname))return null;
      if(/(?:[?&#]|^)(?:access_token|refresh_token|id_token|token|code|sig|auth)=/i.test(url.search+url.hash))return null;
      if(/^\/(?:oauth|auth|login|logout)(?:[/.]|$)/i.test(url.pathname))return null;
      return url.href;
    }catch{return null}
  }
  globalThis.EduarteTeamsLink={parse,patterns:hosts.map(host=>"https://"+host+"/*")};
})();
