# Jämförpriset

Jämförpriset is a learning app for children on [Skolappar](https://www.skolappar.org).

## Play it

**https://jamforpriset.skolappar.org/** – free, no account, works on a tablet, a phone and a computer.
In the catalogue: https://www.skolappar.org/app/jamforpriset

> Procent i vardagen för åk 8: jämförpris, förändringsfaktor, andel och hastighet. Levande modeller och uppgifter som klättrar i nivå.

## About Skolappar

[Skolappar](https://www.skolappar.org) (formerly skolappar.com) is a free catalogue of learning apps for
children, made by parents who build apps for their own children with their AI agents. The apps are open
source: free to play, free to share and free to build on.

## Build your own

Connect your AI agent (Claude, ChatGPT, Hermes, Cursor …) to **`https://www.skolappar.org/mcp`**. It gets the
build guide, ready-made starters, Kotten the mascot and the checks, and it submits the finished app for review.

Publish the app wherever you like:

- **[Shipholm](https://shipholm.com)** is made for it – your agent publishes in one step, a push to `main` is
  the deploy, it runs in Europe and small apps are free. It also gives the app recorded Swedish voices,
  pictures in Skolappar's style and AI of its own.
- **Vercel, Netlify** or any other web host works just as well – Skolappar only needs a public https address.

## About this app

Procent i vardagen för åk 8: jämförpris, förändringsfaktor, andel och hastighet. Levande modeller och uppgifter som klättrar i nivå.

![Jämförpriset](https://www.skolappar.org/images/0fdaa0d764dc494286273eccbf8687f6.png)

**Spela:** https://jamforpriset.skolappar.org · **På Skolappar:** [skolappar.org/app/jamforpriset](https://www.skolappar.org/app/jamforpriset) · öppen källkod (MIT)

## Om appen

Vilken förpackning är billigast per kilo, vad kostade jackan före rean, och hur långt hinner bussen på 45 minuter? Fem stationer tränar andel, del och helhet, procent som decimaltal och bråk, förändringsfaktor framåt och baklänges, jämförpris i kr/kg, kr/l och kr/st och hastighet med km/h och m/s. Varje station börjar med en levande modell – en stapel med triangel, hundra rutor, staplar före och efter, en hylla med förpackningar och en buss på en väg – och en fråga där du gissar först. Sedan klättrar uppgifterna från åk 7-nivå till kluringar, med ledtrådar i tre steg och förklaringar av just ditt misstag. Blandad utmaning samlar allt. Lgr22 matematik 7–9: MA.7-9.5.1, 5.2 och 5.3. Inga konton, ingen reklam.

## Läroplanen

Jämförpriset följer Lgr22 och tränar det här centrala innehållet:

- **Matematik, åk 7–9 – Samband och förändring:** Proportionalitet och hur det används för att uttrycka skala, likformighet och förändring. (MA.7-9.5.1)
- **Matematik, åk 7–9 – Samband och förändring:** Härledda enheter, till exempel km/h och kr/kg. (MA.7-9.5.2)
- **Matematik, åk 7–9 – Samband och förändring:** Procent och förändringsfaktor för att uttrycka förändring samt beräkningar med procent i vardagliga situationer och inom olika ämnesområden. (MA.7-9.5.3)

## Om Skolappar

Jämförpriset är en av apparna på [Skolappar](https://www.skolappar.org) – enkla pedagogiska appar som föräldrar bygger för att göra lärande tillgängligt för alla barn. Apparna följer svensk läroplan (Lgr22), är gratis att använda och är öppen källkod. Jämförpriset körs på [Shipholm](https://shipholm.com), som driftar appar på servrar i EU.

## Kör lokalt

Vanlig HTML, CSS och JavaScript utan byggsteg. Servera mappen med valfri webbserver:

```bash
python3 -m http.server 8080
```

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

## Fakta och källor

Jämförpris: prisinformationslagen (2004:347) och Konsumentverket. Moms 25 % på de flesta varor: Skatteverket.
Priserna i uppgifterna är påhittade exempel, ungefär som i en svensk matbutik.

## Integritet

Inget konto, ingen reklam. Stjärnor, nivåer och ljudval sparas bara i `localStorage` (nycklar som börjar med
`jamforpriset:`). Den enda externa filen är Skolappars `kotten.js` (anonyma räkningar av omgångar). Ingen
talsyntes; ljuden görs i webbläsaren.

## Bygg en egen app

Koppla din AI-agent (Claude, ChatGPT, Cursor med flera) till `https://www.skolappar.org/mcp`. Agenten får byggguiden, färdiga startmallar, maskoten Kotten och kontrollerna, och den skickar in den färdiga appen för granskning.

Appen kan publiceras var som helst med en publik https-adress. [Shipholm](https://shipholm.com) är gjort för det: agenten publicerar i ett steg, varje push till `main` blir en ny version och appen körs i Europa.

## Licens

Koden är öppen källkod under MIT-licensen – se [LICENSE](LICENSE).

## License

MIT – free to use, share and change. See [LICENSE](LICENSE).
