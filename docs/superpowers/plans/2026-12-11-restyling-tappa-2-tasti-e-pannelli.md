# Restyling, tappa 2 (tasti grandi, pannelli, mappa del giro) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La home diventa a tasti grandi con pannelli dal basso, la barra in basso sparisce a favore di freccia e casa, e il giro di misura parte dalla mappa delle piante.

**Architecture:** Un solo componente `Pannello` sopra il dialogo dal basso che c'è già, con l'apertura ricordata nella cronologia (il gesto indietro chiude il pannello). Le voci dei pannelli sono scritte una volta in `src/lib/voci.ts` e usate anche dalle pagine `/laboratorio` e `/altro`; la scelta dello strumento diventa un componente usato dal pannello e da `/misura`. La mappa è una pagina nuova che riusa `GrigliaPiante`.

**Tech Stack:** React 19, react-router 7, Base UI Dialog, Tailwind 4 + tw-animate-css, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-11-restyling-bianco-design.md` (Movimento, Navigazione, Avvisi).

## Global Constraints

- Ramo `claude/restyling-bianco`. Niente push, merge su `master` o deploy senza il sì esplicito dell'utente.
- Nessun cambiamento a dati, database, ruoli, export, coda d'invio.
- Un giro di misura non chiede più tocchi di oggi **per pianta**; nessun ritorno alla mappa fra una pianta e l'altra.
- "Un tasto con più scelte apre un pannello; con una sola apre la pagina."
- Pannello: si chiude toccando fuori, con Esc e con "Chiudi"; focus dentro e poi di nuovo sul tasto; un componente solo.
- Movimento: solo lo scorrimento dei pannelli e la reazione dei tasti al tocco; con `prefers-reduced-motion` niente scorrimenti.
- Avvisi: mai solo colore (numero o segno, più testo per i lettori di schermo); nessuna finestra che si apre da sola.
- Bersagli del tocco almeno 44 px; WCAG 2.2 AA.
- Testi, commenti e nomi dei test in italiano semplice.
- Ogni commit finisce con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Gesto indietro del telefono con un pannello aperto: si chiude il pannello e si resta sulla home.
- "Scatta una foto" dal pannello: il pannello si chiude e la foto scelta si carica lo stesso.
- Senza rete e senza le misure del giorno: la mappa non inventa stati e il giro parte comunque.
- Casa con valori non salvati (misura, modifica misura, nota, impostazioni): chiede prima, e "Scarta" porta alla home.
- Nome dell'esperimento lungo con casa e coda in testata: si legge su due righe, nessun tasto esce dallo schermo a 320 px.

---

### Task 1: Il pannello

**Files:**
- Create: `src/components/Pannello.tsx`, `src/components/Pannello.test.tsx`, `src/lib/usePannello.ts`
- Modify: `src/components/ui/dialog.tsx` (ramo `posizione === "basso"`)

**Interfaces:**
- Produces: `Pannello({ aperto: boolean, titolo: string, onChiudi: () => void, children: ReactNode })`
- Produces: `usePannello<N extends string>(): { aperto: N | null; apri(nome: N): void; chiudi(): void }`

- [ ] **Step 1: test che falliscono** — in `Pannello.test.tsx`, con una pagina di prova dentro `MemoryRouter` (voci `['/prima', '/home']`, indice 1), due pulsanti "Apri A" e un link dentro il pannello con `replace`:

```tsx
it('si apre con il titolo e porta il focus dentro')            // getByRole('dialog', { name: 'A' }) contiene document.activeElement
it('"Chiudi" lo chiude e il focus torna sul tasto')            // queryByRole('dialog') null; pulsante 'Apri A' toHaveFocus
it('Esc lo chiude')
it('toccando fuori si chiude')
it('il gesto indietro chiude il pannello e resta sulla pagina') // navigate(-1): niente dialog, posizione '/home'
it('passando da un pannello a un altro, un solo indietro torna alla pagina')
it('da un link del pannello, indietro torna alla pagina senza pannello')
it('chiuso due volte di fila non esce dalla pagina')           // doppio click su Chiudi: posizione '/home'
```

- [ ] **Step 2:** `npx vitest run src/components/Pannello.test.tsx` → FAIL (moduli inesistenti).
- [ ] **Step 3: scrivere `usePannello`.** Il nome del pannello aperto sta in `location.state.pannello`. `apri` naviga sullo stesso percorso con quello stato: aggiunge una voce se non c'era un pannello, la sostituisce se c'era. `chiudi` fa `navigate(-1)` una volta sola finché lo stato non è cambiato.
- [ ] **Step 4: scrivere `Pannello`.** `Dialog` + `DialogContent posizione="basso" showCloseButton={false}`, `DialogTitle`, i figli, in fondo un `Button variant="ghost"` "Chiudi" a tutta larghezza. In `dialog.tsx` il ramo "basso" aggiunge `data-open:slide-in-from-bottom data-closed:slide-out-to-bottom motion-reduce:data-open:slide-in-from-bottom-0 motion-reduce:data-closed:slide-out-to-bottom-0` e raggio `rounded-t-3xl`.
- [ ] **Step 5:** `npx vitest run src/components/Pannello.test.tsx src/pages/MisuraPianta.test.tsx` → PASS (il foglio "Vai alla pianta" usa lo stesso ramo).
- [ ] **Step 6: Commit** — `feat(pannello): pannello dal basso con indietro del telefono` (insieme a questo piano).

### Task 2: Voci scritte una volta, `/laboratorio` e `/altro`

**Files:**
- Create: `src/lib/voci.ts`, `src/components/ElencoVoci.tsx`
- Modify: `src/pages/Laboratorio.tsx`, `src/pages/Altro.tsx`
- Test: `src/pages/Laboratorio.test.tsx`, Create `src/pages/Altro.test.tsx`

**Interfaces:**
- Produces: `interface VoceMenu { nome: string; icona: LucideIcon; to: string }`
- Produces: `vociLaboratorio(espId): VoceMenu[]` = Pesatura (`Scale`), Taratura e stress idrico (`Droplets`); `vociAltro(espId): VoceMenu[]` = Impostazioni (`Settings`), Catalogo strumenti (`Library`)
- Produces: `ElencoVoci({ voci: VoceMenu[], etichetta: string, sostituisci?: boolean })` — `<nav aria-label={etichetta}>` di link alti 60 px, fondo `bg-carta-ombra`, angoli `rounded-2xl`, icona verde decorativa; `sostituisci` mette `replace` sui link (nei pannelli).
- Produces: la classe esportata `VOCE_PANNELLO` dello stesso aspetto, per le voci che sono pulsanti.

- [ ] **Step 1: test** — `Altro.test.tsx`: `it('ha solo Impostazioni e Catalogo strumenti')` (due link, href `/esperimenti/E/impostazioni` e `/catalogo`; `queryByRole('link', { name: 'Oggi' })` null). `Laboratorio.test.tsx` resta com'è.
- [ ] **Step 2:** `npx vitest run src/pages/Altro.test.tsx` → FAIL (Oggi c'è ancora).
- [ ] **Step 3:** scrivere `voci.ts` ed `ElencoVoci`; le due pagine usano quelli. La prop `nav` resta fino al Task 6.
- [ ] **Step 4:** `npx vitest run src/pages/Altro.test.tsx src/pages/Laboratorio.test.tsx` → PASS.
- [ ] **Step 5: Commit** — `refactor(voci): voci di Laboratorio e Altro in un punto solo`

### Task 3: La mappa del giro

**Files:**
- Create: `src/pages/MappaGiro.tsx`, `src/pages/MappaGiro.test.tsx`
- Modify: `src/lib/percorsi.ts`, `src/App.tsx`, `src/lib/useAvviaMisura.ts`, `src/pages/SceltaStrumento.tsx`, `src/pages/MisuraPianta.tsx`
- Test: `SceltaStrumento.test.tsx`, `Oggi.test.tsx`, `MisuraPianta.test.tsx`

**Interfaces:**
- Produces: `percorsoMappaGiro(espId, strumentoId)` → `/esperimenti/:espId/misura/:strumentoId` (rotta nuova)
- Produces: `useAvviaMisura(espId): { avvia(riga: RigaStrumento, opzioni?: { replace?: boolean }): void; riprendi(riga, opzioni?): void }` — `avvia` va alla mappa, `riprendi` direttamente alla pianta `riga.prossima`; entrambe vanno alla fine del giro se `prossima` è `null`, e ricordano lo strumento.

- [ ] **Step 1: test della mappa** (`MappaGiro.test.tsx`, stesse finzioni di `SceltaStrumento.test.tsx`):

```tsx
it('ha il nome dello strumento, "34 di 56 fatte" e la griglia')   // group 'Piante del giro', 56 pulsanti
it('conta le incomplete: "34 di 56 fatte · 1 incompleta"')
it('"Prima da fare: #35" porta a quella pianta')
it('un tocco su una cella porta a quella pianta')
it('rispetta l\'ordine del giro scelto')                          // "Al contrario": "Prima da fare: #56"
it('con il giro finito il pulsante è "Fine giro"')
it('senza le misure del giorno non mostra stati e parte dalla prima: "Parti dalla #1"')
it('con una data di rilievo diversa da oggi mostra il banner')
it('strumento archiviato o inesistente: lo dice e rimanda alla scelta')
it('un lettore legge SOLO_LETTURA_MISURE e non ha la griglia')
it('la freccia porta a /misura')
```

- [ ] **Step 2: aggiornare le attese esistenti.** `SceltaStrumento.test.tsx` e `Oggi.test.tsx`: dove un tocco sullo strumento arrivava a `/misura/<s>/<pianta>`, ora arriva a `/misura/<s>` (le righe "fine" restano). `"Riprendi" porta alla prima pianta non fatta` resta com'è. `MisuraPianta.test.tsx`: la freccia "Indietro" (non da scheda) porta a `/esperimenti/E/misura/<s>`; le attese del gesto indietro di sistema restano.
- [ ] **Step 3:** `npx vitest run src/pages/MappaGiro.test.tsx src/pages/SceltaStrumento.test.tsx src/pages/Oggi.test.tsx src/pages/MisuraPianta.test.tsx` → FAIL solo sulle attese nuove.
- [ ] **Step 4: scrivere `MappaGiro`.** `AppShell` con titolo = nome strumento e `indietro={percorsoNuovaMisura(espId)}`; `BannerData`; riga di stato; `GrigliaPiante` con `celleGriglia(config.piante, stati, null, ordineGiro)`; pulsante principale in `BarraAzioni`. Dati da `useConfig`, `useMisureGiorno`, `useOggi`, `useCampoStore`, `useLetturaInAnticipo`; caricamento, errore e senza rete come in `MisuraPianta` (senza le misure: la frase "Le misure di oggi non sono ancora arrivate." al posto della griglia). Poi rotta, `percorsi`, hook, e `verso` di `MisuraPianta` (`daScheda` resta com'è).
- [ ] **Step 5:** stesso comando → PASS.
- [ ] **Step 6: Commit** — `feat(giro): mappa delle piante dopo la scelta dello strumento`

### Task 4: Diario con una nota nuova all'arrivo

**Files:**
- Modify: `src/lib/percorsi.ts` (`ArrivoDiario`, `leggiArrivoDiario`), `src/pages/Diario.tsx`
- Test: `src/pages/Diario.test.tsx`

**Interfaces:**
- Produces: `ArrivoDiario.nuova?: boolean`

- [ ] **Step 1: test**

```tsx
it('arrivando con { nuova: true } apre una nota nuova vuota')           // titolo "Nuova nota"
it('con una bozza a metà riprende la bozza, non una nuova')
it('la richiesta si consuma: ricaricando non riapre l\'editor')          // location.state senza `nuova`
it('per un lettore non apre l\'editor')
```

- [ ] **Step 2:** `npx vitest run src/pages/Diario.test.tsx` → FAIL il primo e il terzo.
- [ ] **Step 3:** aggiungere il campo (solo `=== true` passa) e consumarlo nello stesso effetto di `nuovaPerPianta`.
- [ ] **Step 4:** → PASS.
- [ ] **Step 5: Commit** — `feat(diario): si può arrivare con una nota nuova`

### Task 5: La home a tasti grandi

**Files:**
- Create: `src/components/giro/ScegliStrumento.tsx` (da `SceltaStrumento.tsx`: `testoSecondario`, `DataRilievo`, elenco), `src/components/home/Tasto.tsx`, `src/components/home/UltimeMisure.tsx`, `src/components/home/PannelliHome.tsx`
- Modify: `src/pages/HomeEsperimento.tsx`, `src/pages/SceltaStrumento.tsx`, `src/lib/voci.ts`
- Test: `src/pages/HomeEsperimento.test.tsx`

**Interfaces:**
- Consumes: `Pannello`, `usePannello`, `ElencoVoci`, `vociLaboratorio`, `vociAltro`, `useAvviaMisura`, `ArrivoDiario.nuova`
- Produces: `ScegliStrumento({ espId, config, sostituisci?: boolean })`
- Produces: `type NomePannello = 'misura' | 'dati' | 'ultime' | 'diario' | 'laboratorio' | 'altro'`

Home, dall'alto: titolo = nome; riga "56 piante · in corso" (o "concluso", "1 pianta"); tasto grande verde "Nuova misura" con sotto "SPAD, 34 di 56" se c'è un giro a metà; griglia a due colonne Oggi, Piante, Dati, Diario e foto, Laboratorio, Altro. Oggi (`percorsoOggi`) e Piante (`percorsoPiante`) sono link; gli altri sono pulsanti con `aria-haspopup="dialog"`. Spariscono la fascia verde, l'anello, le quattro iconcine e l'elenco "Ultime misure". Il lettore al posto del tasto grande legge "Solo lettura" e "Puoi guardare, esportare e duplicare l'esperimento."

| Pannello | Voci |
|---|---|
| Nuova misura | `ScegliStrumento` |
| Dati | Grafici (`percorsoDataset`), Ultime misure (apre `ultime`), Esporta Excel (`percorsoEsporta`) |
| Ultime misure | strumenti attivi dal più recente, "ultima 11/12 · oggi" o "mai misurato", verso `percorsoDataset(espId, { s })` |
| Diario e foto | Nuova nota (`percorsoDiario`, stato `{ nuova: true }`), Scatta una foto, Diario, Galleria; il lettore ha solo le ultime due |
| Laboratorio | `vociLaboratorio` |
| Altro | `vociAltro` |

- [ ] **Step 1: riscrivere i test della home.** I gruppi "intestazione", "lettura in anticipo", "caricamento ed errori", "numerino" restano (l'`aspettaLaHome` diventa `findByRole('button', { name: /^Nuova misura/ })`; "riassume" attende `56 piante · in corso`). "le sezioni" e "la striscia" diventano:

```tsx
it('ha il tasto grande e i sei tasti, in quest\'ordine')
it('Oggi e Piante aprono la pagina; gli altri un pannello')
it('Dati ha Grafici, Ultime misure ed Esporta Excel con i loro indirizzi')
it('Ultime misure ordina dalla più recente e porta al grafico dello strumento')
it('Ultime misure senza date lette mostra Caricamento, senza dati finti')
it('Diario e foto: "Nuova nota" porta al Diario con { nuova: true }')
it('"Scatta una foto" apre la fotocamera, chiude il pannello e la foto si carica')   // click sull'input spiato; change dopo la chiusura chiama caricaFoto
it('Laboratorio e Altro hanno le stesse voci delle loro pagine')
it('Nuova misura apre il pannello con data, ordine e strumenti; SPAD porta alla mappa')
it('"Riprendi dalla pianta 35" va dritto alla pianta')
it('con un giro a metà il tasto dice "SPAD, 34 di 56"')                              // e le altre regole esistenti: finito, archiviato, in caricamento, errore = solo il titolo
it('un lettore non ha Nuova misura né le voci che scrivono, e legge "Solo lettura"')
```

- [ ] **Step 2:** `npx vitest run src/pages/HomeEsperimento.test.tsx` → FAIL sui test nuovi.
- [ ] **Step 3: spostare la scelta dello strumento** in `ScegliStrumento`; `SceltaStrumento` resta il guscio con i permessi. `npx vitest run src/pages/SceltaStrumento.test.tsx` → PASS senza modifiche ai test.
- [ ] **Step 4: scrivere la home.** `Tasto` è alto almeno 108 px, `rounded-3xl bg-carta-ombra`, `transition-transform active:scale-[.97] motion-reduce:active:scale-100`; accetta `to` oppure `onClick`, più `children` per il numerino. `useCaricaFoto(espId)`, l'`<input type="file" accept="image/*" capture="environment" hidden>` e `StatoCaricamentoFoto` stanno nella pagina, **fuori dal pannello** (chiudendosi lo smonterebbe); il click sull'input avviene dentro il tocco, prima di `chiudi()`. `useGiroInCorso` cambia il testo in `` `${nome}, ${fatte} di ${totale}` ``.
- [ ] **Step 5:** `npx vitest run src/pages/HomeEsperimento.test.tsx src/pages/ruoli.test.tsx` → PASS.
- [ ] **Step 6: Commit** — `feat(home): tasti grandi e pannelli`

### Task 6: Via la barra, arriva la casa

**Files:**
- Delete: `src/components/NavEsperimento.tsx`
- Modify: `src/components/AppShell.tsx`; le nove pagine con `nav={espId}` (Altro, Dataset, ElencoPiante, HomeEsperimento, Laboratorio, pesatura/Pesatura, pesatura/Sessione, taratura/SessioneTaratura, taratura/Taratura); le pagine con `onIndietro` (Catalogo, Diario, MisuraPianta, ModificaMisura, NuovoEsperimento, impostazioni/PaginaImpostazioni); `src/components/scheda/useModuloProtetto.tsx`
- Test: `AppShell.test.tsx`, `MisuraPianta.test.tsx`, `ModificaMisura.test.tsx`, `Diario.test.tsx`, i test delle impostazioni, `Dataset.test.tsx`

**Interfaces:**
- Produces: in `AppShell`, `onIndietro` diventa `onUscita?: (evento: MouseEvent<HTMLAnchorElement>, destinazione: string) => void`, chiamato da freccia **e** casa; la prop `nav` sparisce.
- La casa è un link con `aria-label="Home dell'esperimento"`, presente se la rotta ha `:espId` (`useParams` dentro `AppShell`) e non si è già su quella home.
- `useModuloProtetto` restituisce `onUscita` (stessa firma) al posto di `onIndietro(percorso)`.

- [ ] **Step 1: test**

```tsx
// AppShell
it('dentro un esperimento ha il tasto casa verso la sua home')
it('sulla home e fuori da un esperimento la casa non c\'è')
it('freccia e casa chiamano onUscita con la loro destinazione')
// MisuraPianta, ModificaMisura, Diario, impostazioni: una coppia per pagina
it('la casa con valori non salvati chiede prima; "Scarta" porta alla home')
it('la casa senza modifiche porta subito alla home')
// Diario
it('durante il salvataggio la casa non porta via')
```

- [ ] **Step 2:** `npx vitest run src/components/AppShell.test.tsx src/pages` → FAIL sui test nuovi.
- [ ] **Step 3: implementare.** `main` usa sempre `pb-[calc(var(--altezza-barra-azioni,0px)+2.5rem)]`; l'`h1` passa da `truncate` a `line-clamp-2 leading-tight`. Diario: la conferma ricorda la destinazione toccata. ModificaMisura: se la destinazione è quella della freccia fa il ritorno di oggi; altrimenti (casa) chiede solo se modificata, poi va alla destinazione. Togliere `nav` ovunque, il file della barra e i commenti che la nominano (`percorsi.ts`, `Laboratorio.tsx`, `Altro.tsx`). In `Dataset.test.tsx` e `HomeEsperimento.test.tsx` togliere le attese sulla barra.
- [ ] **Step 4:** `npx vitest run` → PASS; `npx tsc -b` → nessun errore (la firma cambiata segnala ogni punto dimenticato); `grep -rn "NavEsperimento\|nav={" src` → nessun risultato.
- [ ] **Step 5: Commit** — `feat(navigazione): freccia e casa al posto della barra in basso`

### Task 7: Verifica

- [ ] **Step 1:** `npm test`, `npm run build`, `npm run test:sw`, `npm run test:bundle` → tutto verde; `npm run lint` → nessun errore nuovo rispetto a `5e4808b`.
- [ ] **Step 2:** nel browser a 375×812 (server `fastlab-prova`, dati finti): home; ogni pannello, chiusura con "Chiudi", fuori ed Esc; indietro con pannello aperto; SPAD → mappa → "Prima da fare" → salvare due piante → casa; casa con un valore non salvato.
- [ ] **Step 3:** a 320×568: home e testata con nome lungo, nessuno scorrimento orizzontale (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] **Step 4:** revisione finale di tutta la tappa, poi dire all'utente cosa non è stato visto sul telefono vero.

## Rimandato alla tappa 3

Scheda pianta a tasti (con il puntino su "Ultimi valori"), Esperimenti, filtro dell'Elenco piante, Dataset, Oggi, Esporta, Impostazioni, sessioni di Pesatura e Taratura, `DESIGN.md`.
