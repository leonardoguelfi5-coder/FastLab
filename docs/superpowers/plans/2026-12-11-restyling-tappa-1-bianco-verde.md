# Restyling, tappa 1 (bianco e verde) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** L'app passa dal verde scuro al bianco con il verde come colore d'azione, senza cambiare disposizione né funzioni.

**Architecture:** I colori stanno nei token di `src/index.css`; fuori da lì ci sono solo i colori dei grafici (`src/domain/grafico.ts`), la schermata d'avvio (`index.html`), il manifest e due ritocchi in due componenti. Si cambiano quei punti, nient'altro.

**Tech Stack:** React 19, Vite, Tailwind 4, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-11-restyling-bianco-design.md` (sezioni Aspetto, Movimento per la sola schermata d'avvio, Consegna a tappe).

## Global Constraints

- Ramo `claude/restyling-bianco`. Niente merge su `master` e niente deploy di produzione senza il sì esplicito dell'utente.
- Nessun cambiamento a funzioni, testi, dati, database, export (colonne e fogli), coda d'invio.
- Contrasti WCAG 2.2 AA: testo 4.5:1; bordi dei controlli, icone e serie dei grafici 3:1.
- I token restano tutti in `:root`, con gli stessi nomi (un tema scuro potrà tornare come opzione).
- Caratteri, icone dell'app e logo invariati.
- Italiano semplice in commenti e nomi dei test, come nel resto del codice.
- Il primo commit della tappa porta anche i documenti già scritti: spec, questo piano, `GLOSSARY.md`, `docs/idee-future.md`.

## Review Focus

- App già installata sul telefono: resta scura finché non si tocca "Nuova versione · Aggiorna" o si riapre; è atteso, va detto all'utente.
- Immagine del grafico dentro l'Excel: fondo bianco, assi, legenda e serie leggibili.
- Toast, dialoghi e menu su fondo bianco: si staccano dalla pagina e si leggono.
- Home dell'esperimento con un giro a metà: l'anello di avanzamento si vede sulla fascia verde.
- Pulsanti disabilitati e bordi dei campi: si distinguono anche sotto luce forte.

---

### Task 1: Token bianchi e grafici

**Files:**
- Modify: `src/index.css` (commento in testa, blocco `:root`, titolo del blocco finale "Restyling scuro verde")
- Modify: `src/domain/grafico.ts` (`COLORI_SERIE`, `COLORI_GRAFICO` e i loro commenti)
- Create: `src/tema.test.ts`
- Test: `src/domain/grafico.test.ts`, `src/components/dataset/GraficoSvg.test.tsx`, `src/components/pesatura/GraficoCurve.test.tsx`, `src/lib/graficoPng.test.ts` (devono restare verdi senza modifiche)

**Interfaces:**
- Produces: stessi nomi di token e di costanti di oggi; cambiano solo i valori.

Valori dei token:

| Token | Valore | Token | Valore |
|---|---|---|---|
| `--carta` | `#ffffff` | `--inchiostro` | `#0f7a5e` |
| `--foglio` | `#ffffff` | `--inchiostro-scuro` | `#0b6650` |
| `--carta-ombra` | `#f4f5f6` | `--inchiostro-velato` | `#e6f4ee` |
| `--riga` | `#e6e9ea` | `--registrato` | `#0f7a5e` |
| `--riga-forte` | `#c9d1ce` | `--registrato-velato` | `#e6f4ee` |
| `--riga-controllo` | `#788884` | `--attenzione` | `#8a5a00` |
| `--grafite` | `#17211e` | `--attenzione-velato` | `#fdf3df` |
| `--grafite-tenue` | `#52615c` | `--errore` | `#b42318` |
| `--errore-scuro` | `#912018` | `--errore-velato` | `#fdecea` |
| `--fascia` | `#0f7a5e` | `--velo` | `rgb(10 20 17 / 0.35)` |

`color-scheme: light`; `--ombra-galleggiante: 0 1px 2px rgb(10 20 17 / 0.08), 0 8px 24px rgb(10 20 17 / 0.14)`; `--ombra-dialogo: 0 2px 6px rgb(10 20 17 / 0.1), 0 20px 48px rgb(10 20 17 / 0.2)`.

`--foglio` resta bianco perché è anche il testo sui pulsanti verdi.

Grafici: `COLORI_SERIE = ['#0e7490', '#c2410c', '#6d28d9', '#a16207', '#be185d', '#2563eb', '#b91c1c', '#86198f']` (petrolio, arancio, viola, ocra, magenta, blu, rosso, prugna). `COLORI_GRAFICO`: `carta #ffffff`, `foglio #ffffff`, `grafite #17211e`, `grafiteTenue #52615c`, `riga #e6e9ea`, `rigaForte #c9d1ce`.

- [ ] **Step 1: Scrivere il test che fallisce** in `src/tema.test.ts`

```ts
/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COLORI_GRAFICO, COLORI_SERIE } from '@/domain/grafico'

const css = readFileSync('src/index.css', 'utf8')
const token = (nome: string) => css.match(new RegExp(`--${nome}:\\s*(#[0-9a-f]{6});`))?.[1] ?? ''

function luminanza(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrasto(a: string, b: string): number {
  const [alto, basso] = [luminanza(a), luminanza(b)].sort((x, y) => y - x)
  return (alto + 0.05) / (basso + 0.05)
}

describe('tema chiaro', () => {
  it('fondo bianco e schema chiaro', () => {
    expect(css).toContain('color-scheme: light')
    expect(token('carta')).toBe('#ffffff')
    expect(token('inchiostro')).toBe('#0f7a5e')
  })

  it.each([
    ['grafite', 'carta'], ['grafite', 'carta-ombra'], ['grafite-tenue', 'carta'], ['grafite-tenue', 'carta-ombra'],
    ['inchiostro', 'carta'], ['inchiostro', 'inchiostro-velato'], ['foglio', 'inchiostro'], ['foglio', 'errore'],
    ['attenzione', 'attenzione-velato'], ['errore', 'errore-velato'], ['foglio', 'attenzione'], ['foglio', 'fascia'],
  ])('il testo %s su %s arriva a 4.5:1', (testo, fondo) => {
    expect(contrasto(token(testo), token(fondo))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['carta', 'carta-ombra'])('il bordo dei controlli arriva a 3:1 su %s', fondo => {
    expect(contrasto(token('riga-controllo'), token(fondo))).toBeGreaterThanOrEqual(3)
  })

  it('le serie dei grafici arrivano a 3:1 sul fondo del grafico', () => {
    for (const colore of COLORI_SERIE) expect(contrasto(colore, COLORI_GRAFICO.foglio), colore).toBeGreaterThanOrEqual(3)
  })

  it('i colori scritti nel grafico sono quelli dei token', () => {
    expect(COLORI_GRAFICO).toEqual({
      carta: token('carta'), foglio: token('foglio'), grafite: token('grafite'),
      grafiteTenue: token('grafite-tenue'), riga: token('riga'), rigaForte: token('riga-forte'),
    })
  })
})
```

- [ ] **Step 2:** `npx vitest run src/tema.test.ts` → FAIL (`color-scheme: dark`, `--carta` = `#0f2523`).
- [ ] **Step 3:** Applicare i valori delle tabelle a `src/index.css` e `src/domain/grafico.ts`; aggiornare i commenti che parlano di tema scuro o di contrasti vecchi.
- [ ] **Step 4:** `npx vitest run src/tema.test.ts src/domain/grafico.test.ts src/components/dataset src/components/pesatura src/lib/graficoPng.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(tema): bianco e verde, colori dei grafici` (con i documenti elencati nei Global Constraints).

### Task 2: Schermata d'avvio e manifest

**Files:**
- Modify: `index.html` (meta `theme-color`, blocco `<style>` dello splash, script che imposta il colore)
- Modify: `public/manifest.webmanifest` (`background_color`, `theme_color`)
- Modify: `src/lib/splash.ts` (`DURATA_MINIMA_MS`)
- Modify: `src/lib/splash.test.ts` (i colori finti nel `<meta>` di prova diventano `#ffffff`)
- Test: `src/tema.test.ts`

**Interfaces:**
- Produces: `DURATA_MINIMA_MS = 1000`; `DURATA_MINIMA_RIDOTTA_MS` e `DURATA_USCITA_MS` invariati.

- [ ] **Step 1: Aggiungere in `src/tema.test.ts`** (importando `DURATA_MINIMA_MS` da `@/lib/splash`)

```ts
describe('avvio', () => {
  const html = readFileSync('index.html', 'utf8')
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))

  it('pagina, splash e manifest sono bianchi', () => {
    expect(html).toContain('<meta name="theme-color" content="#ffffff" />')
    expect(html).not.toContain('#0f2523')
    expect([manifest.background_color, manifest.theme_color]).toEqual(['#ffffff', '#ffffff'])
  })

  it('dura un secondo e le animazioni di ingresso ci stanno dentro', () => {
    expect(DURATA_MINIMA_MS).toBe(1000)
    const ingressi = [...html.matchAll(/splash-(?:alone|tendina|arrivo|nome|sale) (\d+)ms var\(--splash-ease\) (\d+)ms/g)]
      .filter(m => Number(m[2]) < 1000) // la barra "sto ancora caricando" parte dopo
    expect(ingressi.length).toBeGreaterThanOrEqual(5)
    for (const m of ingressi) expect(Number(m[1]) + Number(m[2]), m[0]).toBeLessThanOrEqual(1000)
  })
})
```

- [ ] **Step 2:** `npx vitest run src/tema.test.ts` → FAIL su colori e durata.
- [ ] **Step 3:** In `index.html`: fondo `#ffffff`, testo `#17211e`, accento `#0f7a5e`, motto `rgb(23 33 30 / 0.7)`, fondo della barra `rgb(23 33 30 / 0.1)`, alone `rgb(15 122 94 / 0.12)` che sfuma in trasparente; togliere `.splash-luce` (elemento, stile, keyframe: su bianco non si vede). Durata e ritardo in ms: alone 800/0; tendina 640/80; arrivo 720/80; nome 600/300; motto (`splash-sale`) 450/500; barra invariata come comparsa ma da 1400. Manifest e `DURATA_MINIMA_MS` come sopra.
- [ ] **Step 4:** `npx vitest run src/tema.test.ts src/lib/splash.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(avvio): schermata d'avvio bianca di un secondo`.

### Task 3: Ritocchi nei componenti e verifica

**Files:**
- Modify: `src/pages/HomeEsperimento.tsx` (`AnelloGiro`: l'arco usa `stroke="#ffffff"` e la traccia `rgb(255 255 255 / 0.25)`; oggi l'arco è `var(--inchiostro)`, che sulla fascia verde sparirebbe)
- Modify: `src/components/NavEsperimento.tsx` (ombra del "+": `rgb(15_122_94/0.35)` al posto del menta)
- Modify: `src/components/ui/button.tsx` (solo il commento "dal fondo scuro")
- Test: `src/pages/HomeEsperimento.test.tsx`

- [ ] **Step 1: Test che fallisce** in `src/pages/HomeEsperimento.test.tsx`, accanto a `con uno strumento a metà giro dice "SPAD in corso · 34/56"` e con la stessa preparazione:

```ts
  it('l\'arco del giro è bianco sulla fascia', async () => {
    useCampoStore.getState().setStrumento('E', strumento('SPAD').id)
    vi.mocked(misureDelGiorno).mockResolvedValue(misureSpad(34))
    vaiAllaPagina()
    await within(await aspettaLaHome()).findByText(/SPAD in corso · 34\/56/)
    expect(document.querySelector('svg circle[stroke-linecap="round"]')).toHaveAttribute('stroke', '#ffffff')
  })
```
- [ ] **Step 2:** `npx vitest run src/pages/HomeEsperimento.test.tsx` → FAIL (`var(--inchiostro)`).
- [ ] **Step 3:** Applicare le tre modifiche.
- [ ] **Step 4:** `npm test`, `npm run build`, `npm run test:sw`, `npm run test:bundle` → tutti PASS. Due test possono scadere solo sotto carico: rilanciarli da soli e riportarlo.
- [ ] **Step 5: Prova nel browser a 375×812** con il server di sviluppo (`preview_start`) e Supabase locale con dati finti (serve Docker acceso; se non c'è, provare solo accesso e registrazione e dirlo): avvio, accesso, elenco, home con giro a metà, scheda pianta, misura, Dataset, Esporta (aprire l'Excel e guardare il grafico), un toast, un dialogo, un menu. Annotare ogni testo o bordo che non si legge e correggerlo nel token, non nel componente.
- [ ] **Step 6: Commit** `fix(tema): anello del giro e ombra del più su fondo chiaro`.

## Dopo la tappa

Chiedere all'utente prima di fare il push del ramo. Il push crea un'anteprima su Vercel da provare sul telefono. **Prima di indicargliela, controllare quale database usa l'anteprima:** se è quello vero, la prova è solo di lettura. Online solo con il suo sì.
