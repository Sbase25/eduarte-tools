<template>
  <p class="note">{{ $t("Eduarte Tools maakt Eduarte fijner. Gemaakt door een mbo-student, voor mbo-studenten.") }}</p>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Werkt op") }}</h3>
    <span class="setting-subtitle">{{ $t("Eduarte-portalen op educus.nl en eduarte.nl met de gewone school- of Microsoft-login.") }}</span>
  </div>
  <div class="setting">
    <h3 class="setting-title">{{ $t("Volg Eduarte Tools") }}</h3>
    <span class="setting-subtitle">
      {{ $t("Nieuws, tips en updates op Instagram:") }}
      <a :href="instagramUrl" target="_blank" rel="noopener noreferrer">@{{ instagramHandle }}</a>
    </span>
  </div>
  <div class="setting">
    <h3 class="setting-title">Credits</h3>
    <span class="setting-subtitle">
      {{ $t("Het rooster in je agenda werkt zoals") }}
      <a href="https://github.com/Vexirale/Eduarte-to-iCal" target="_blank" rel="noopener noreferrer">Eduarte-to-iCal</a>
      {{ $t("van Vexirale: via de login van de Eduarte Student-app, met uitval en wijzigingen gemarkeerd. Geïnspireerd door") }} <a href="https://github.com/QkeleQ10/Study-Tools" target="_blank" rel="noopener noreferrer">Study Tools</a>.
    </span>
  </div>
  <div class="setting">
    <h3 class="setting-title">Privacy</h3>
    <span class="setting-subtitle">{{ $t("Je instellingen blijven lokaal. Bij serversynchronisatie bewaart de agendaservice ook een versleutelde vernieuwingssleutel. Idee of probleem? Stuur een DM op Instagram.") }}</span>
  </div>
</template>

<script setup>
const instagramHandle = 'eduartetools'
const instagramUrl = `https://www.instagram.com/${instagramHandle}/`
</script>
