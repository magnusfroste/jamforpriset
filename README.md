# Jämförpriset

Procent och samband för åk 8 (matematik, passar åk 7–9): andel, del och helhet, procent som decimaltal och bråk,
förändringsfaktor, jämförpris och hastighet – räknat som i vardagen. Ren HTML, CSS och JavaScript utan byggsteg,
byggd på Skolappars startmall "stationer" (`core.js` är motorn, oförändrad). `tasks.js` har uppgifterna,
`models.js` de levande modellerna och `app.js` själva omgången.

## Upplägg
Varje station börjar med en **modell att utforska** och en fråga där eleven **gissar först**, följd av ett
genomräknat exempel. Sedan kommer sex uppgifter som klättrar från **Nivå 1 (åk 7)** via Nivå 2 (åk 8) och Nivå 3
(åk 9) till **Kluring**. Rätt på första försöket ger en nivå upp, två missar en nivå ned. Ledtrådar finns i tre
steg, ett fel svar får en förklaring av *just det misstaget*, missade uppgifter kommer tillbaka som repetition, och
fyra rätt i rad gör stationen "klar". Varje station slutar med "Det här kan du nu".

Alla tal i uppgifterna slumpas och räknas fram i koden från heltal (ören, gram, minuter, tiondels procent), så att
svaren alltid är exakta och förklaringarna stämmer. Generatorerna är testade mot en oberoende exakt uträkning över
hundratusentals dragningar.

## Stationer
1. **Andel, del och helhet** – en stapel (helheten = 100 %) och triangeln del = andel · helhet: tryck på det som
   är okänt. Uppgifter om elever, månadspeng, filmer, godis och matcher; två steg ("av resten") och en kluring
   där andelen ändras när någon tillkommer.
2. **Procent i vardagen** – hundra rutor att färga med fingret; samma mängd som bråk, decimaltal och procent.
   8 % = 0,08, 120 % = 1,2, 3/8 = 37,5 %, vilka former är lika, vilket tal är störst, procent eller procentenheter.
3. **Förändringsfaktor** – staplar före och efter, med faktorn framåt (·) och baklänges (/), i ett eller två steg.
   Hitta faktorn, nytt och gammalt värde, förändringen i procent – och baklänges: "efter 20 % rabatt kostar den
   240 kr". Kluringar: två steg baklänges och momsen i ett pris.
4. **Jämförpriset** – en hylla med havregryn, juice, ägg och kaffe: ändra pris och storlek och se jämförpriset
   och vilken som är billigast per kilo, liter eller styck. kr/kg, kr/l och kr/st med g, cl, dl och hg, priset för en
   bit ost, stor eller flera små förpackningar, "20 % mer innehåll" och en utmaning i modellen.
5. **Hastighet** – en buss eller cykel på en väg och klockor som fylls timme för timme. s = v · t, minuter som
   delar av en timme (45 min = 0,75 h, inte 0,45 h), km/h ↔ m/s, medelhastighet, möten och upphinnande.
6. **Blandad utmaning** – åtta uppgifter från alla stationer, från Nivå 2.

## Lgr22 (matematik 7–9)
- **MA.7-9.5.3** Procent och förändringsfaktor för att uttrycka förändring samt beräkningar med procent i
  vardagliga situationer och inom olika ämnesområden.
- **MA.7-9.5.2** Härledda enheter, till exempel km/h och kr/kg.
- **MA.7-9.5.1** Proportionalitet och hur det används för att uttrycka skala, likformighet och förändring.

Samma id:n står i `curriculum.json` och i rutan "För dig som är vuxen" på startskärmen.

## Fakta och källor
Jämförpris: prisinformationslagen (2004:347) och Konsumentverket. Moms 25 % på de flesta varor: Skatteverket.
Priserna i uppgifterna är påhittade exempel, ungefär som i en svensk matbutik.

## Integritet
Inget konto, ingen reklam. Stjärnor, nivåer och ljudval sparas bara i `localStorage` (nycklar som börjar med
`jamforpriset:`). Den enda externa filen är Skolappars `kotten.js` (anonyma räkningar av omgångar). Ingen
talsyntes; ljuden görs i webbläsaren.
