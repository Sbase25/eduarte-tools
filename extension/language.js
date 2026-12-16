// Translate only labels owned by the extension. Never send text to a translation service.
(() => {
  const labels = {
    "Teams-link (optioneel)": "Teams link (optional)",
    "Plak een directe HTTPS-link naar Microsoft Teams.": "Paste a direct HTTPS link to Microsoft Teams.",
    "Bewaard in deze browser": "Saved in this browser",
    "Afgerond": "Completed",
    "Laden mislukt.": "Could not load.",
    "Geen passende reis gevonden.": "No suitable journey found.",
    "NS-reis instellen": "Set up NS travel",
    "NS-reis wijzigen": "Edit NS trip",
    "Ververs": "Refresh",
    "Plan bij NS": "Plan with NS",
    "Vertrek trein": "Train departure",
    "Vertrekstation": "Departure station",
    "Aankomststation": "Arrival station",
    "Zoek station": "Find a station",
    "Naar station (min)": "To station (min)",
    "Naar school (min)": "To school (min)",
    "Automatisch NS-advies via Eduarte Tools": "Automatic NS travel advice via Eduarte Tools",
    "Gebruik de volledige stationsnamen. Tel overstap- en looptijd mee. Alleen als je op ‘Plan bij NS’ klikt, gaan je stations en aankomsttijd naar NS.": "Enter full station names. Allow time for transfers and walking. Your stations and arrival time go to NS only when you click “Plan with NS”.",
    "Bij het bekijken van je rooster stuurt Eduarte Tools je stations en gewenste aankomsttijd via de agendaserver naar NS.": "When you view your timetable, Eduarte Tools sends your stations and desired arrival time to NS through the calendar server.",
    "Reis opslaan": "Save trip",
    "Route wissen": "Remove route",
    "Annuleren": "Cancel",
    "Geen eerste les om een reis voor te plannen.": "No lessons to plan a trip for.",
    "De eerste les is al begonnen.": "Your first lesson has already started.",
    "De aankomsttijd op het station is al voorbij.": "The arrival time at the station has passed.",
    "Reisadvies kan vanaf 31 dagen voor vertrek.": "Plan journeys up to 31 days ahead.",
    "NS-reisadvies ophalen…": "Checking NS journeys…",
    "Kies twee verschillende stations.": "Choose two different stations.",
    "Kies twee verschillende stations uit de lijst.": "Choose two different stations from the list.",
    "Zet automatisch reisadvies uit om de NS Reisplanner te gebruiken.": "Turn off automatic advice to use the NS journey planner.",
    "Opslaan mislukt. Probeer het opnieuw.": "Could not save. Please try again.",
    "Kies een trein vóór de aankomsttijd.": "Choose a train that leaves before the arrival time.",
    "Deze vertrektijd is voorbij.": "This departure time has passed.",
    "Aanwezigheidsdoel": "Attendance goal",
    "Lesduur": "Lesson length",
    "Per les": "By lesson",
    "Per lesuur": "By period",
    "Aanwezig": "Present",
    "Geoorloofd afwezig": "Excused absence",
    "Ongeoorloofd afwezig": "Unexcused absence",
    "Niet geregistreerd": "Not recorded",
    "lesuren": "periods",
    "lesuur": "period",
    "Lesuren": "Periods",
    "Alles tonen": "Show all",
    "Status onbekend": "Unknown status",
    "Geen lessen gevonden.": "No lessons found.",
    "Kies een heel percentage van 1 tot 100.": "Enter a whole percentage from 1 to 100.",
    "Kies een lesduur van 1 tot 24 hele lesuren.": "Enter 1 to 24 whole periods per lesson.",
    "Onvoldoende gegevens voor je doel": "Not enough data for your goal",
    "Niet alle registraties in deze periode zijn herkenbaar.": "Some attendance records could not be read.",
    "Nog geen geregistreerde lesuren": "No periods recorded yet",
    "Je ziet je voortgang zodra er lesuren zijn geregistreerd.": "Progress will appear once attendance is recorded.",
    "Geoorloofde afwezigheid telt mee.": "Excused absences count as absences.",
    "Geoorloofde afwezigheid telt mee. Niet-geregistreerde lesuren tellen niet mee.": "Excused absences count as absences. Unrecorded periods are excluded.",
    "100% is deze periode niet meer haalbaar": "100% is no longer possible for this period",
    "Je haalt je doel zolang je geen lesuur mist": "Attend every period to stay on target",
    "Doel opgeslagen": "Goal saved",
    "Opslaan mislukt. Je instellingen gelden alleen op deze pagina.": "Could not save. Your settings apply only to this page.",
    "Aanwezig van alle geregistreerde lesuren": "Attended out of all recorded periods",
    "Mijn afwezigheid": "My absences",
    "Mijn aanwezigheid": "My attendance",
    "Mijn lessen": "My lessons",
    "Afwezige uren": "Hours absent",
    "Originele grafieken": "Original charts",
    "Terug naar overzicht": "Back to overview",
    "Verdeling van afwezige uren": "Absence breakdown",
    "Aanwezigheid in uren": "Attendance in hours",
    "Absentiemeldingen": "Absence reports",
    "Presentie": "Attendance",
    "Aanwezigheid": "Attendance",
    "Absentie": "Absence",
    "Overzicht": "Overview",
    "Verlof": "Leave",
    "Stage": "Internship",
    "Studie": "Studies",
    "Studiewijzers": "Study guides",
    "Werklijst": "Assignments",
    "Resultaten": "Results",
    "Agenda": "Timetable",
    "Profiel": "Profile",
    "Uitloggen": "Sign out",
    "Documenten": "Documents",
    "Werkweek": "Work week",
    "Raster": "Grid",
    "Dag": "Day",
    "Programma": "Schedule",
    "Andere dagen": "Other days",
    "Lestijd deze week": "Class time this week",
    "Geen lessen op deze dag.": "No lessons on this day.",
    "Indeling van het rooster": "Timetable layout",
    "Bekijk lesdetails": "View lesson details",
    "Vrij": "Free",
    "Maandag": "Monday",
    "Dinsdag": "Tuesday",
    "Woensdag": "Wednesday",
    "Donderdag": "Thursday",
    "Vrijdag": "Friday",
    "Zaterdag": "Saturday",
    "Zondag": "Sunday",
    "ma": "Mon",
    "di": "Tue",
    "wo": "Wed",
    "do": "Thu",
    "vr": "Fri",
    "za": "Sat",
    "zo": "Sun",
    "Vandaag": "Today",
    "Morgen": "Tomorrow",
    "Goedemorgen": "Good morning",
    "Goedemiddag": "Good afternoon",
    "Goedenavond": "Good evening",
    "Goedenacht": "Good night",
    "Volgende les": "Next lesson",
    "Nu bezig": "In progress",
    "Hierna": "Next",
    "Geen les op dit moment": "No lessons right now",
    "Geen lessen vandaag": "No lessons today",
    "Widgets aanpassen": "Customise widgets",
    "Op je startpagina": "On your home page",
    "Begroeting en datum": "Greeting and date",
    "Huidige en volgende les": "Current and next lesson",
    "Weer": "Weather",
    "Weer laden…": "Loading weather…",
    "Ververs weerbericht": "Refresh weather",
    "Snelkoppelingen": "Quick links",
    "Rooster": "Timetable",
    "Taken": "Tasks",
    "Focus-timer": "Focus timer",
    "Opgeslagen": "Saved",
    "Opslaan mislukt": "Could not save",
    "Klaar": "Done",
    "Hele week": "Full week",
    "Rooster laden…": "Loading timetable…",
    "Geen weekgegevens beschikbaar.": "No timetable data for this week.",
    "+ Nieuw": "+ New",
    "Bijv. Verslag Nederlands": "e.g. English essay",
    "Opdracht": "Assignment",
    "Inleverdatum": "Due date",
    "Bewaar": "Save",
    "Annuleer": "Cancel",
    "Geen deadlines gepland.": "No upcoming deadlines.",
    "Verlopen": "Overdue",
    "Afronden": "Complete",
    "Wat moet ik halen?": "What grade do I need?",
    "Huidig gemiddelde": "Current average",
    "Totale weging tot nu": "Total weight so far",
    "Gewenst gemiddelde": "Target average",
    "Weging volgende toets": "Next test weight",
    "Je hebt nodig": "You need",
    "Nieuwe taak": "New task",
    "Taak toevoegen": "Add task",
    "Geen openstaande taken.": "No open tasks.",
    "Afgevinkte taken wissen": "Clear completed tasks",
    "Pauze": "Pause",
    "pauze": "break",
    "lange pauze": "long break",
    "Mijn cijfers": "My grades",
    "Cijfers": "Grades",
    "Cijfer": "Grade",
    "Cijfercalculator": "Grade calculator",
    "Matrix en toetsdetails ↗": "Matrix and test details ↗",
    "Cijfers ophalen…": "Loading grades…",
    "Alle": "All",
    "Per vak": "By subject",
    "Laatste": "Latest",
    "Alle resultaten": "All results",
    "Laatste resultaten": "Latest results",
    "Klik op een cijfer om te rekenen": "Select a grade to calculate",
    "Klik op een cijfer om het mee te laten tellen.": "Select a grade to include it.",
    "Zonder opgegeven weging telt een cijfer 1×. Pas dit aan in de calculator.": "Grades without a weight count once. Change the weight in the calculator.",
    "Weergave": "View",
    "Weging": "Weight",
    "weging": "weight",
    "Cijfer of vak toevoegen": "Add grade or subject",
    "Sluiten": "Close",
    "Sluiten (Esc)": "Close (Esc)",
    "Vak laden": "Load subject",
    "Voeg toe": "Add",
    "Wis alles": "Clear all",
    "Doelgemiddelde": "Target average",
    "Volgende weging": "Next weight",
    "Gewogen gemiddelde": "Weighted average",
    "Mediaan": "Median",
    "Gewicht": "Weight",
    "Klik op cijfers in de tabel of laad een heel vak. Met + voeg je zelf een cijfer toe.": "Select grades or load a subject. Use + to add a grade.",
    "Zonder weging telt een cijfer 1×. Klik op de weging om die aan te passen.": "Grades without a weight count once. Select a weight to edit it.",
    "Controleer je doel en de weging.": "Check your target and weight.",
    "Geen lessen met deze status in deze periode.": "No lessons with this status in this period.",
    "Volgend cijfer": "Next grade",
    "Haal minimaal een": "You need at least",
    "les": "lesson",
    "lessen": "lessons",
    "Weging aanpassen": "Adjust weight",
    "Lijst": "List",
    "Toon lesuren": "Show periods",
    "Toevoegen": "Add",
    "Weer niet beschikbaar": "Weather unavailable",
    "Afmelden": "Sign out",
    "Werkweekrooster": "Work week",
    "Cijfers per vak in de volgorde van Eduarte": "Grades by subject in Eduarte order",
    "presentie": "attendance",
    "Aanwezigheid per les": "Attendance by lesson",
    "Geoorloofd": "Excused",
    "Ongeoorloofd": "Unexcused",
    "Afwezig": "Absent",
    "Afwezigheid": "Absence",
    "Geen stages in dit overzicht": "No internships in this view",
    "Geen studiewijzers gevonden": "No study guides found",
    "Geen verlofaanvragen in dit overzicht": "No leave requests in this view",
    "Alles": "All",
    "Studievoortgang": "Study progress",
    "Roosterwijzigingen": "Timetable changes",
    "Kies bij": "Choose",
    "wat je hier wilt zien.": "to show items here."
  };
  // chrome.storage is async, so keep a synchronous copy of the choice: scripts that read
  // `english` before it loads would otherwise follow the browser language instead.
  const cacheKey="et-language";
  let cached=null;
  try{cached=localStorage.getItem(cacheKey)}catch{}
  let english = ["en","nl"].includes(cached) ? cached==="en"
    : /^en\b/i.test(globalThis.chrome?.i18n?.getUILanguage?.() || navigator.language);
  const ready = new Promise(resolve=>{
    if (!globalThis.chrome?.storage?.local) return resolve();
    chrome.storage.local.get("eduarteLanguage", data=>{
      if (["en","nl"].includes(data?.eduarteLanguage)) english=data.eduarteLanguage==="en";
      try{localStorage.setItem(cacheKey,english?"en":"nl")}catch{}
      resolve();
    });
  });
  function period(n) {
    return n.replace(",",".")+(n==="1"?" period":" periods");
  }
  function translate(s) {
    if (!english || !s) return s;
    if (Object.hasOwn(labels,s)) return labels[s];
    return s
      .replace(/^Je kunt nog (\d+) (?:lesuur|lesuren) missen$/, (_,n)=>"You can miss "+period(n))
      .replace(/^Je kunt nog (\d+) (?:les|lessen) van (\d+) lesuren missen$/, (_,n,size)=>"You can miss "+n+(n==="1"?" lesson":" lessons")+" of "+period(size))
      .replace(/^Nog (\d+) (?:lesuur|lesuren) aanwezig voor (\d+)%$/,(_,n,target)=>"Attend "+period(n)+" in a row to reach "+target+"%")
      .replace(/^Ruimte voor (\d+) (?:lesuur|lesuren), minder dan één les$/,(_,n)=>"You can miss "+period(n)+", less than a full lesson")
      .replace(/^([\d,]+)% aanwezig in deze periode · ([\d,]+) van ([\d,]+) (?:lesuur|lesuren)$/,(_,p,n,total)=>p.replace(",",".")+"% attendance this period · "+n.replace(",",".")+" of "+period(total))
      .replace(/^Uiterlijk (\d\d:\d\d) in (.+)$/, "Arrive by $1 in $2")
      .replace(/^Vertrek thuis om /,"Leave home at ")
      .replace(/^Cijfers in berekening /,"Selected grades ")
      .replace(/^Periode (\d+)$/,"Period $1")
      .replace(/^die (.+)× meetelt voor een gemiddelde van (.+)\.$/,"with weight $1× for an average of $2.")
      .replace(/^voor een (.+) gemiddeld$/,"for a $1 average")
      .replace(/^([\d,]+) uur$/,"$1 h")
      .replace(/^(\d+) (lessen|les)( vandaag| gehad)?$/,(_,n,v,tail)=>n+(n==="1"?" lesson":" lessons")+(tail===" vandaag"?" today":tail?" completed":""))
      .replace(/^(\d+) dagen$/,"$1 days")
      .replace(/^Geen lessen op (.+)\.$/,"No lessons on $1.")
      .replace(/^Lessen · /,"Lessons · ")
      .replace(/^(Aanwezig|Geoorloofd afwezig|Ongeoorloofd afwezig|Niet geregistreerd) · /,(_,l)=>labels[l]+" · ")
      .replace(/^(\d+)( lesuur| lesuren) · /,(_,n)=>period(n)+" · ")
      .replace(/^(Goedemorgen|Goedemiddag|Goedenavond|Goedenacht),$/,(_,l)=>labels[l]+",")
      .replace(/^over (?=\d)/,"in ").replace(/^nog$/,"left")
      .replace(/\bingepland · /,"scheduled · ").replace(/ pauze$/," break")
      .replace(/^(\d+)u\b/,"$1h").replace(/, vandaag$/,", today");
  }
  // Restrict both the root and the selectors. Never replace elements or touch input values.
  function localize(element) {
    for(const node of element.childNodes) {
      if(node.nodeType!==3)continue;
      const label=node.data.trim(), value=translate(label);
      if(label!==value)node.data=node.data.replace(label,()=>value);
    }
    for(const key of ["placeholder","aria-label","title"]){
      const label=element.getAttribute(key);
      if(label && translate(label)!==label)element.setAttribute(key,translate(label));
    }
  }
  function bind(root, selectors) {
    ready.then(()=>{
      if(!english)return;
      const update=node=>{
        if(node.nodeType===1 && node.matches(selectors))localize(node);
        for(const element of node.querySelectorAll?.(selectors)||[])localize(element);
      };
      update(root);
      new MutationObserver(records=>{
        for(const record of records){
          if(record.type==="characterData"){
            const p=record.target.parentElement;
            if(p?.matches(selectors))localize(p);
          }else{
            if(record.target.matches?.(selectors))localize(record.target);
            for(const added of record.addedNodes)if(added.nodeType===1)update(added);
          }
        }
      }).observe(root,{childList:true,subtree:true,characterData:true});
    });
  }
  globalThis.EduarteLocale={bind,translate,localize,ready,get english(){return english},get locale(){return english?"en-GB":"nl-NL"}};
})();
