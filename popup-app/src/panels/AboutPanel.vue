<template>
  <p class="note">Eduarte Tools maakt Eduarte fijner. Gemaakt door een mbo-student, voor mbo-studenten.</p>
  <div class="setting">
    <h3 class="setting-title">Werkt op</h3>
    <span class="setting-subtitle">Eduarte-portalen op educus.nl en eduarte.nl met de gewone school- of Microsoft-login.</span>
  </div>
  <div class="setting">
    <h3 class="setting-title">Volg Eduarte Tools</h3>
    <span class="setting-subtitle">
      Nieuws, tips en updates op Instagram:
      <a :href="instagramUrl" target="_blank" rel="noopener noreferrer">@{{ instagramHandle }}</a>
    </span>
  </div>
  <div class="setting">
    <h3 class="setting-title">Privacy</h3>
    <span class="setting-subtitle">Je inloggegevens en instellingen blijven in deze browser. Idee of probleem? Stuur een DM op Instagram.</span>
  </div>
</template>

<script setup>
const instagramHandle = 'eduartetools'
const instagramUrl = `https://www.instagram.com/${instagramHandle}/`
</script>
