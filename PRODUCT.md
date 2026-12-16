# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: mbo students who use the Dutch Eduarte student portal every school day to check their timetable, grades, attendance and assignments. The website (`docs/index.html`, sbase25.github.io/eduarte-tools) is for those students: they arrive from Instagram, a classmate or a store listing and decide whether to install the extension.

## Product Purpose
Eduarte Tools is a free browser extension (Chrome, Edge, Firefox 128+) that makes the Eduarte portal faster and more personal: automatic sign-in, themes and dark mode, a redesigned dashboard with widgets, grade tools, timetable in your own calendar, deadlines with Teams assignments, NS travel advice and Dutch/English. Success for the website: a student understands what it does within seconds and installs it from the right store.

## Positioning
Built by a student for students, free and open source. It works inside the real Eduarte portal rather than replacing it, and keeps personal data in the student's own browser.

## Operating Context
Students open Eduarte on a laptop at school or at home, often alongside Teams on the web. Many discover the extension on a phone first (Instagram @eduartetools), then install it on their laptop.

## Capabilities and Constraints
Keep the existing extension permissions, storage keys, portal selectors and Vue event bindings. The popup and injected UI share theme choices. Keep all presets and custom colors available.
Install links: Chrome Web Store `https://chromewebstore.google.com/detail/mmjkngjpdflanccahmndkofkpgnkbcnm` (also works in Edge), Firefox Add-ons `https://addons.mozilla.org/nl/firefox/addon/eduarte-tools/`. Source: `https://github.com/Sbase25/eduarte-tools`. Privacy policy: `docs/privacy.html`.
The website is static HTML/CSS served by GitHub Pages from `docs/` on `main`.

## Brand Commitments
Use concise Dutch labels, the existing name and icon (`docs/icon.png`, `extension/icons/`), and clear feedback for changes.
The website must state that Eduarte Tools is unofficial and not made by Topicus/Eduarte.
The website should feel like the extension itself (user's request, 2026-12-16): its forest-green and mint identity from `extension/forest.css` and `extension/shell.css`.

## Evidence on Hand
- User count: 91 users, as of commit `2a9e620` (2026-12-11, "Krijtbord · 91 als bedankje voor 91 gebruikers"). Use only this number or a newer one the user gives; never round up.
- Product screenshots are allowed (user approved), made with fake data only: never real grades, names or school data.
- No testimonials, reviews, ratings or press exist. Do not invent them.

## Product Principles
- Student first: every claim answers "what does this do for my school day?"
- Honest and local: say plainly what stays in the browser and what is unofficial.
- Show the real product, not a generic app.

## Accessibility & Inclusion
Students read on phones and laptops in bright classrooms; target WCAG 2.2 AA contrast and full keyboard use.
