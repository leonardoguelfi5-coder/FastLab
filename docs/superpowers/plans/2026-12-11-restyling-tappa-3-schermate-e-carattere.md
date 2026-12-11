# Restyling bianco, tappa 3: le altre schermate e il carattere nuovo

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** un carattere nuovo in tutta l'app e le schermate rimaste ripulite: poche cose a vista, il resto dietro tasti.

**Architecture:** il carattere cambia nei token di `src/index.css` (più avvio e grafici, che lo scrivono a parte). Le schermate riusano i pezzi della tappa 2 (`Tasto`, `Pannello`, `usePannello`, `Espandibile`); dati, richieste e salvataggi non cambiano.

**Tech Stack:** React 19, Vite, TypeScript, Tailwind 4, Base UI, react-router 7, TanStack Query, Vitest + Testing Library, `@fontsource-variable/inter`.

**Spec:** `docs/superpowers/specs/2026-12-11-restyling-bianco-design.md` (tabella "Le altre schermate" e "Aspetto").

## Global Constraints

- Niente push, merge su `master` o pubblicazione senza il sì esplicito dell'utente.
- Nessuna modifica a dati, database, ruoli, export Excel, coda d'invio.
- Nessun tocco in più per pianta durante un giro di misure.
- **Il carattere nuovo vale per tutte le pagine dell'app**, compresi avvio, accesso, avvisi e grafici (anche PNG). Dei vecchi non resta nulla.
- Bersagli al tocco di almeno 44 px; contrasto WCAG 2.2 AA; un avviso non è mai solo colore.
- Un tasto con più scelte apre un pannello o una tendina; con una sola apre la pagina. Si chiude toccando fuori, con Esc o con "Chiudi".
- Testi, commenti e nomi dei test in italiano semplice.
- Ogni commit finisce con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. `.claude/` non va nei commit.
- Ramo: `claude/restyling-tappa-3`, da `origin/master`.

## Review Focus

1. Un pannello più alto dello schermo (la storia di una pianta con mesi di misure): scorre, e "Chiudi" si raggiunge. Test nel Task 3.
2. Dalla Storia si apre una misura e si torna: si ritrova la Storia aperta; se la misura è stata eliminata la pagina regge. Task 3.
3. Misure non caricate o senza rete: i tasti non mostrano numeri né pallini inventati; il pannello dice l'errore con "Riprova"; "Dati pianta" funziona. Task 3.
4. Nomi lunghi con il carattere nuovo (trattamento, etichetta, voci della legenda nel PNG) a 320 px: niente testo tagliato o sovrapposto. Task 1 e Task 11.
5. In Esporta, una tendina chiusa con un errore lo mostra sulla riga chiusa: "Scarica Excel" spento non resta senza spiegazione. Task 8.

---

### Task 1: Il carattere nuovo in tutta l'app

**Scelta:** Inter, uno solo per testo, titoli e numeri (cifre della stessa larghezza). Quello delle immagini era il carattere del programma di disegno, che non si può mettere nell'app. Se l'utente ne sceglie un altro, cambiano solo il pacchetto e il nome.

**Files:**
- Modify: `package.json`, `src/main.tsx`, `src/index.css`, `index.html`, `src/domain/grafico.ts`, `src/lib/graficoPng.ts`, `src/components/dataset/GraficoSvg.tsx`, `src/components/pesatura/GraficoCurve.tsx`
- Test: `src/lib/carattere.test.ts` (nuovo), `src/domain/grafico.test.ts`, `src/lib/fontDati.test.ts`, `src/lib/graficoPng.test.ts`, `src/components/dataset/GraficoSvg.test.tsx`

**Interfaces:**
- Produces: `FONT_DATI = '"Inter Variable", system-ui, sans-serif'`; `larghezzaTesto(testo: string): number` in `src/domain/grafico.ts` (px a corpo 11), al posto di `LARGHEZZA_CARATTERE`.

- [ ] **Step 1: test che falliscono**

`src/lib/carattere.test.ts` legge i file come testo:
```ts
it('nessun file dell\'app nomina più i vecchi caratteri', () => {
  // tutti i .ts/.tsx/.css sotto src (esclusi i .test.), index.html e package.json
  expect(colpevoli).toEqual([])   // /Atkinson|Space Grotesk|atkinson-hyperlegible|space-grotesk/
})
it('testo, numeri e titoli usano Inter', () => {
  // in src/index.css le quattro righe --font-sans, --font-mono, --font-heading, --font-display
  expect(riga).toContain('"Inter Variable"')
})
```
In `grafico.test.ts`:
```ts
it('una scritta di maiuscole larghe misura più di una di cifre lunga uguale', () => {
  expect(larghezzaTesto('MWMW')).toBeGreaterThan(larghezzaTesto('1234'))
  expect(larghezzaTesto('il.i')).toBeLessThan(larghezzaTesto('1234'))
  expect(larghezzaTesto('')).toBe(0)
})
```
Run: `npx vitest run src/lib/carattere.test.ts src/domain/grafico.test.ts` — Expected: FAIL.

- [ ] **Step 2: realizza**

`npm install @fontsource-variable/inter` e `npm uninstall` dei tre pacchetti vecchi; import in `main.tsx`; i quattro token in `index.css`; in `index.css` anche `.font-mono { font-variant-numeric: tabular-nums; }`; i due `font-family` dell'avvio in `index.html`; `@font-face` e file woff2 latino (`@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url`, pesi 100–900) nei due grafici e in `graficoPng.ts`.

`larghezzaTesto` somma per carattere: `MWmw%@` 10,2; altre maiuscole 7,9; cifre 7,1; `iIljr.,:;|!'()` e spazio 3,8; il resto 6,3. Sostituisce `length * LARGHEZZA_CARATTERE` nelle due misure (legenda e asse Y).

Aggiorna i test che aspettavano il nome vecchio.

- [ ] **Step 3:** `npx vitest run src/lib src/domain src/components/dataset src/components/pesatura` — Expected: PASS. Poi `npm run build && npm run test:sw` — Expected: PASS.
- [ ] **Step 4: Commit** `feat(aspetto): Inter in tutta l'app, anche nei grafici`

---

### Task 2: Il tasto con l'avviso

**Files:** Modify `src/components/home/Tasto.tsx`; Test `src/components/home/Tasto.test.tsx` (nuovo)

**Interfaces:**
- Produces: `Tasto` accetta `avviso?: { quanti: number; testo: string }`; la classe `TASTO` è esportata.

- [ ] **Step 1: test**
```ts
it('con un avviso mostra il numero in ambra e lo dice anche a parole', () => {
  // avviso={{ quanti: 2, testo: '2 dati mancanti' }}
  expect(tasto).toHaveTextContent('2')
  expect(tasto).toHaveAccessibleName(/2 dati mancanti/)
})
it('con quanti 0 non mostra niente', () => { expect(tasto).not.toHaveTextContent('0') })
```
Run: Expected FAIL. Il numero sta in un cerchio ambra (`bg-attenzione text-foglio`) in alto a destra, `aria-hidden`; `testo` in `sr-only`.
- [ ] **Step 2:** realizza; `npx vitest run src/components/home` — PASS.
- [ ] **Step 3: Commit** `feat(tasti): un tasto può portare un avviso`

---

### Task 3: La scheda pianta

**Files:**
- Modify: `src/pages/SchedaPianta.tsx`, `src/components/scheda/{MisuraQuestaPianta,UltimiValori,AvvisiMancanti,FotoPianta}.tsx`
- Create: `src/components/scheda/PannelliPianta.tsx`
- Test: `src/pages/SchedaPianta.test.tsx`

**Interfaces:**
- Consumes: `Tasto` con `avviso` (Task 2), `Pannello`, `usePannello`, `useCaricaFoto`, `StatoCaricamentoFoto`.
- Produces: `useAvvisiMancanti(espId, config, misure, oggi): string[]` in `AvvisiMancanti.tsx`; `type NomePannelloPianta = 'valori' | 'storia' | 'dati' | 'foto'`.

**La pagina, dall'alto:** "Pianta #35" e trattamento → tasto grande **Misura** (non più nella barra in basso) → griglia a due colonne: **Ultimi valori** (data dell'ultima misura; avviso = dati mancanti), **Storia** ("N giorni"), **Dati pianta**, **Nota**, **Foto** → stato dei caricamenti foto.

- Nota apre il Diario come oggi (stesso `state`). Foto apre il pannello con "Scatta" e "Dalla galleria"; i due selettori di file stanno fuori dal pannello e il `click()` avviene dentro il tocco, come in `HomeEsperimento`.
- Chi legge soltanto non ha Misura, Nota e Foto, e vede la frase di sola lettura.
- Nel pannello Ultimi valori sotto ogni numero c'è solo "media 45"; la frase intera ("Media del trattamento X il gg/mm") resta in `sr-only`. "fuori dal gruppo" e i dati mancanti restano scritti.

- [ ] **Step 1: test nuovi** (e aggiorna quelli esistenti aprendo prima il pannello, con un aiuto `apriPannello(nome)`):
```ts
it('a vista ci sono solo numero, trattamento, Misura e i cinque tasti', ...)
  // queryByText('SPAD') === null; i tasti Ultimi valori, Storia, Dati pianta, Nota, Foto ci sono
it('"Ultimi valori" porta il numero dei dati mancanti, e il pannello li elenca', ...)
it('nel pannello sotto il valore c\'è "media 45" e a voce la frase intera', ...)
it('chi legge soltanto non ha Misura, Nota e Foto', ...)
it('se le misure non si caricano i tasti non mostrano numeri e il pannello ha "Riprova"', ...)
it('una storia lunga sta in un pannello che scorre, con "Chiudi" in fondo', ...)
  // il dialog ha la classe overflow-y-auto e il pulsante Chiudi esiste
it('tornando dalla modifica di una misura la Storia è ancora aperta', ...)
it('una misura sola si fa partire con un tocco', ...)   // stesso numero di tocchi di oggi
```
- [ ] **Step 2:** `npx vitest run src/pages/SchedaPianta.test.tsx` — Expected: FAIL.
- [ ] **Step 3:** realizza. `PannelliPianta` segue `PannelliHome`: un solo `Pannello`, il nome resta durante la chiusura.
- [ ] **Step 4:** stesso comando — PASS.
- [ ] **Step 5: Commit** `feat(pianta): scheda a tasti, tutto il resto nei pannelli`

---

### Task 4: Elenco piante

**Files:** Modify `src/pages/ElencoPiante.tsx`; Test `src/pages/ElencoPiante.test.tsx`

Il menu "Valore mostrato" diventa un tasto sotto la ricerca, che dice la scelta ("Valore: SPAD") e apre il pannello "Valore mostrato": scelta singola, raggruppata per strumento. Scegliendo, il pannello si chiude.

- [ ] **Step 1: test** `'il valore mostrato si sceglie da un pannello e il tasto dice quale'`: tocco su `Valore: SPAD`, scelta di un altro parametro, il pannello sparisce, le righe e il testo del tasto cambiano; il testo cercato resta. Aggiorna i test che usavano il menu.
- [ ] **Step 2:** FAIL → realizza con `usePannello<'valore'>` e `SceltaSingola` → PASS.
- [ ] **Step 3: Commit** `feat(piante): il valore mostrato dietro un tasto`

---

### Task 5: Esperimenti

**Files:** Modify `src/pages/Esperimenti.tsx`; Test `src/pages/Esperimenti.test.tsx`

Schede grandi (`rounded-3xl bg-carta-ombra`, almeno 88 px): nome e **una** riga:
- in corso con misure: `Ultimo rilievo oggi · 12/20 piante`
- in corso senza misure: `20 piante · mai misurato`
- concluso: `Concluso · 20 piante`

Il tasto ⋯ apre un pannello (non più il menu a comparsa) con piante, trattamenti, stato, ruolo se non è proprietario, e "Duplica".

- [ ] **Step 1: test** con le tre righe qui sopra scritte esatte, e `'il resto sta nel pannello di "Altre azioni"'`.
- [ ] **Step 2:** FAIL → realizza → PASS.
- [ ] **Step 3: Commit** `feat(esperimenti): schede grandi con una riga di stato`

---

### Task 6: Grafici (Dataset)

**Files:** Modify `src/pages/Dataset.tsx`, `src/components/dataset/GraficoInterattivo.tsx`; Test `src/pages/Dataset.test.tsx`, `GraficoInterattivo.test.tsx`

**Interfaces:** `GraficoInterattivo` accetta `conLegenda?: boolean` (default `false`).

Il grafico sale subito sotto i filtri. Sotto: "Legenda", "Mostra i valori", "Scarica questa vista". La riga che descrive il grafico va sotto di esso. La legenda nel PNG resta com'è.

- [ ] **Step 1: test** `'la legenda si vede solo toccando "Legenda"'` (`aria-expanded` false → true) e `'il grafico viene prima della sua descrizione'`.
- [ ] **Step 2:** FAIL → realizza → PASS.
- [ ] **Step 3: Commit** `feat(grafici): grafico in primo piano, legenda a richiesta`

---

### Task 7: Oggi

**Files:** Create `src/components/oggi/TastoStrumento.tsx`; Modify `src/pages/Oggi.tsx`; Test `src/pages/Oggi.test.tsx`

**Interfaces:** `TastoStrumento({ strumento, testo, onScegli })`, stesse proprietà di `VoceStrumento` (che resta per il giro); classe `TASTO` del Task 2.

Gli strumenti diventano tasti in griglia a due colonne: icona, nome, progresso. "Da sistemare" resta a vista; la spiegazione sotto il titolo compare solo se c'è almeno un valore.

- [ ] **Step 1: test** `'ogni strumento è un tasto, con il progresso come descrizione'` (`toHaveAccessibleDescription('3/20')`) e `'senza valori da controllare non c\'è la spiegazione'`.
- [ ] **Step 2:** FAIL → realizza → PASS.
- [ ] **Step 3: Commit** `feat(oggi): strumenti come tasti`

---

### Task 8: Esporta

**Files:** Create `src/components/esporta/riassunti.ts`; Modify `src/pages/Esporta.tsx`; Test `riassunti.test.ts`, `src/pages/Esporta.test.tsx`

**Interfaces:** `riassunti(config: ConfigEsperimento, ui: ScelteUi): { cosa: string; piante: string; periodo: string; come: string }`.

Le quattro scelte diventano `Espandibile` chiusi con il riassunto; il problema di una scelta va nella `nota`, visibile anche da chiusa. "Export salvati", riepilogo e "Scarica Excel" restano a vista.

Testi: cosa `Tutti gli strumenti` / `SPAD, Altezza` / `3 strumenti` (oltre due) / `Niente`; piante `Tutte` / `2 trattamenti` / `35, 36` / `Nessuna`; periodo `Tutto` / `Ultime 4 settimane` / `Dal 01/03 al 10/03`; come: nomi brevi attivi (`valori, medie, grafici`) o `Niente`.

- [ ] **Step 1: test** dei riassunti con i testi qui sopra; in pagina `'le scelte partono chiuse'` e `'una scelta con un problema lo dice anche da chiusa'`. Aggiorna gli altri test con un aiuto `apriScelta(nome)`.
- [ ] **Step 2:** FAIL → realizza → PASS.
- [ ] **Step 3: Commit** `feat(esporta): ogni scelta in una tendina col riassunto`

---

### Task 9: Impostazioni, indice

**Files:** Modify `src/pages/impostazioni/IndiceImpostazioni.tsx`; Test `Indice.test.tsx`

Sette `Tasto` con `to`, in due colonne, il riassunto di oggi sotto il nome. Icone Lucide: `Settings2`, `FlaskConical`, `Sprout`, `Gauge`, `Table`, `HardDrive`, `Users`. Le pagine delle sezioni non cambiano.

- [ ] **Step 1: test** `'l\'indice è una griglia di sette tasti, ognuno col suo riassunto'` → FAIL → realizza → PASS.
- [ ] **Step 2: Commit** `feat(impostazioni): indice a tasti`

---

### Task 10: Sessioni di pesatura e taratura

**Files:** Modify `src/pages/pesatura/Sessione.tsx`, `src/pages/taratura/SessioneTaratura.tsx`, `src/components/taratura/Calcolatore.tsx`; Test i due test di sessione

Riepilogo, Pesate e Calcolatore stanno dietro `Espandibile` chiusi (non pannelli: hanno campi e conferme, e con la tastiera aperta un pannello si copre).

- Pesatura: "Pesa" a vista, "Riepilogo" chiuso (riassunto: lo stato della sessione), "Esporta e gestisci" com'è.
- Taratura: "Pesa tutti i vasi" sale in cima come azione principale; le curve restano a vista; "Pesate" e "Calcolatore" chiusi.

**Interfaces:** `Calcolatore` accetta `senzaTitolo?: boolean` (il titolo resta in `sr-only`).

- [ ] **Step 1: test** `'il riepilogo si apre toccandolo'`, `'"Pesa tutti i vasi" è a vista in cima'`, `'calcolatore e pesate partono chiusi'` → FAIL → realizza → PASS.
- [ ] **Step 2: Commit** `feat(sessioni): riepilogo e calcolatore dietro un tasto`

---

### Task 11: Piccoli difetti rimasti dalla tappa 2

**Files:** Modify `src/pages/MappaGiro.tsx`, `src/pages/ModificaMisura.tsx`; Test `src/pages/MappaGiro.test.tsx` e quello di ModificaMisura

- [ ] La mappa non dice "Parti dalla #1" mentre le misure caricano; con una data diversa da oggi non dice "di oggi"; dopo un errore ha "Riprova".
- [ ] La freccia della mappa e il tasto indietro del telefono portano nello stesso posto.
- [ ] Il tasto casa dalla modifica di una misura non lascia la modifica nella cronologia.
- [ ] Per ognuno: test che fallisce, correzione, test che passa.
- [ ] **Commit** `fix(giro): piccoli difetti della mappa e della modifica`

---

### Task 12: DESIGN.md e controllo pagina per pagina

**Files:** Modify `DESIGN.md`

Le pagine Pesata, Modifica misura, Diario, Foto, Catalogo, creazione esperimento, Accedi, Registrati e Inviti cambiano solo aspetto: colori e carattere arrivano già dai token.

- [ ] **Step 1:** riscrivi `DESIGN.md` con colori bianco e verde (da `src/index.css`), Inter, tasti, pannelli, tendine, avvisi. `PRODUCT.md` non si tocca.
- [ ] **Step 2:** `npx vitest run`, `npx tsc -b`, `npm run build`, `npm run test:sw`, `npm run test:bundle` — Expected: tutti passano (un test che scade solo sotto carico si rilancia da solo).
- [ ] **Step 3:** nel browser a 375 e a 320 px, con i dati di prova, apri **ogni pagina** dell'app. Per ognuna: nessuno scorrimento laterale, nessun testo tagliato, e `getComputedStyle` di testo, numeri e titoli dà `Inter Variable`. Guarda anche un PNG scaricato da Grafici con nomi di trattamento lunghi.
- [ ] **Step 4: Commit** `docs(design): l'aspetto nuovo`

## Dopo l'ultimo task

Revisione del ramo intero. Poi si chiede all'utente il sì per l'anteprima sul telefono; la produzione vuole un altro sì.
