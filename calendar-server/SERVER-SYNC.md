# Roosters bijwerken als de browser is afgesloten

De optie **Ook bijwerken als mijn browser dicht is** staat bij **Rooster in je agenda** zodra er een persoonlijke link is. De student geeft hiervoor afzonderlijk toestemming. Bestaande lokale koppelingen blijven lokaal. De roosterweergave en abonnementslink veranderen niet.

## Voor de beheerder

1. Registreer bij de Eduarte-beheerder een eigen publieke OAuth-client die de autorisatiecodeflow met PKCE S256 en refresh-tokens ondersteunt. Gebruik als exacte redirect de uitkomst van `chrome.identity.getRedirectURL("calendar")` voor de gepubliceerde extensie. Voor een ontwikkelversie kan dit adres afwijken. Gebruik uitsluitend toegang waarvoor de school toestemming heeft verleend. Controleer vóór ingebruikname of het privacybeleid de nieuwe verwerking beschrijft.
2. Voer vanuit `calendar-server` de onderstaande opdrachten uit met toegang tot de juiste Cloudflare Worker en D1-database. Controleer eerst de databasebinding in `wrangler.toml`. De migratie voegt de tabel toe voordat de Worker die gaat gebruiken.
   
   ```sh
   npm ci
   npx wrangler whoami
   npx wrangler d1 execute eduarte-agenda --remote --file=schema.sql
   npx wrangler secret put CALENDAR_KEY
   npx wrangler secret put EDUARTE_CLIENT_ID
   npx wrangler secret put EDUARTE_REDIRECT_URI
   npx wrangler secret put EDUARTE_SCHOOLS
   npx wrangler deploy
   ```

   Gebruik voor CALENDAR_KEY 32 cryptografisch willekeurige bytes in standaard base64. Bewaar een reservekopie in een geheimenbeheerder. Vervanging zonder migratie maakt bestaande koppelingen onleesbaar. EDUARTE_SCHOOLS bevat toegestane REST-hostnamen gescheiden door komma's, bijvoorbeeld `tilburg-rest.educus.nl`. Gebruik voor de overige twee waarden de registratie uit stap 1. Zet geen sleutels of leerlinggegevens in Git, logs of een pull request.
3. Test met een daarvoor bestemd account en een aparte agenda-link. Geef toestemming, sluit de browser en controleer na de eerste uitvoering de bijgewerkte feed. Controleer na twee uur of het tijdstip verder loopt. Kalenderapps bepalen zelf wanneer ze hun abonnement verversen. Ontkoppel het account en controleer dat er geen taak meer is.

## Uitvoering

De Worker zoekt elke minuut maximaal drie verschuldigde taken op. Een succesvolle taak wordt na twee uur opnieuw ingepland. Bij een tijdelijke storing blijven bestaande lessen staan en volgt na 15 minuten een nieuwe poging. Bij een verlopen machtiging verwijdert de Worker de sleutel en vraagt de extensie opnieuw toestemming. Controleer achterstand en Worker-limieten voor grotere aantallen accounts.

D1 bewaart de vernieuwingssleutel met AES-GCM, gebonden aan de agenda en de school. Het wachtwoord gaat niet naar de Worker. De server verwerkt het rooster en houdt de eerder opgehaalde lessen beschikbaar als de school tijdelijk onbereikbaar is. De persoonlijke abonnementslink geeft leestoegang en moet privé blijven. Ontkoppelen verwijdert de opgeslagen sleutel. Verwijderen van de link verwijdert ook de bijbehorende taak en opgeslagen lessen. De bestaande dagelijkse opruimtaak verwijdert feeds na 120 dagen zonder updates.

De roosterconversie en verwerking van uitval en wijzigingen bouwen voort op [Eduarte-to-iCal van Vexirale](https://github.com/Vexirale/Eduarte-to-iCal).
