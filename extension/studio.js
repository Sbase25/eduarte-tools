(() => {
  if (!document.querySelector("nav.navigation--student, .result-overview--table, .content-wrapper .content")) return;
  const root = document.documentElement;
  const route = location.pathname.split("/")[1] || "home";
  root.classList.add("et-studio");
  root.dataset.etRoute = route;
  const motion = enabled => root.classList.toggle("et-motion", enabled !== false);
  chrome.storage.local.get("eduarteAnimations", data => motion(data.eduarteAnimations));
  chrome.storage.onChanged.addListener(changes => {
    if (changes.eduarteAnimations) motion(changes.eduarteAnimations.newValue);
  });

  if (!["resultaten","alleresultaten","studievoortgang"].includes(route)) return;
  const matrix = ".result-overview--table";
  function decorate() {
    for (const table of document.querySelectorAll(matrix)) {
      const row = table.tBodies[0]?.rows[0];
      if (!row?.querySelector(".result-overview--grades") || row.cells.length !== 4) continue;
      const head = table.tHead?.rows[0];
      if (head?.cells.length === 1 && head.cells[0].colSpan === 4) {
        head.cells[0].colSpan = 2;
        for (const label of ["Toetscijfers","Resultaat"]) {
          const th = document.createElement("th");
          th.scope = "col";
          th.textContent = label;
          head.append(th);
        }
      }
    }
    const selector = route === "alleresultaten" ? ".content .lozange, .content td:last-child > :only-child, .content .grade-structure--grade" : ".content .lozange";
    for (const el of document.querySelectorAll(selector)) {
      const value = el.textContent.trim();
      if (!/^(?:10|[0-9])(?:[.,]\d+)?$|^(V|O|G|RV|OV|U)$/i.test(value)) continue;
      if (el.parentElement.closest(".lozange,[data-et-grade]") || el.querySelector(".lozange")) continue;
      el.dataset.etGrade = Number(value.replace(",", ".")) < 5.5 || /^(O|OV)$/i.test(value) ? "low" : "normal";
    }
  }
  decorate();
  let frame;
  new MutationObserver(records => {
    if (frame || !records.some(({target}) => target.parentElement?.closest(".content, .content-wrapper") || target.matches?.(".content-wrapper"))) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      decorate();
      if (route === "resultaten") document.dispatchEvent(new Event("et-matrix-change"));
    });
  }).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
