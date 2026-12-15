---
name: FastLab
description: Quaderno di campo digitale per rilievi agronomici in serra e in campo.
colors:
  carta: "#ffffff"
  foglio: "#ffffff"
  carta-ombra: "#f4f5f6"
  riga: "#e6e9ea"
  riga-forte: "#c9d1ce"
  riga-controllo: "#788884"
  grafite: "#17211e"
  grafite-tenue: "#52615c"
  inchiostro: "#0f7a5e"
  inchiostro-scuro: "#0b6650"
  inchiostro-velato: "#e6f4ee"
  registrato: "#0f7a5e"
  registrato-velato: "#e6f4ee"
  attenzione: "#8a5a00"
  attenzione-velato: "#fdf3df"
  errore: "#b42318"
  errore-scuro: "#912018"
  errore-velato: "#fdecea"
typography:
  numero-pianta:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.02em"
    fontFeature: "\"tnum\" 1"
  headline:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 650
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.3
  body:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  campo:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 500
    lineHeight: 1.3
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 550
    lineHeight: 1.3
    letterSpacing: "0.04em"
  dato:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 450
    lineHeight: 1.4
    fontFeature: "\"tnum\" 1"
rounded:
  sm: "6px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  tasto: "24px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
components:
  tasto:
    backgroundColor: "{colors.carta-ombra}"
    textColor: "{colors.grafite}"
    typography: "{typography.title}"
    rounded: "{rounded.tasto}"
    height: "108px"
    padding: "16px"
  button-primary:
    backgroundColor: "{colors.inchiostro}"
    textColor: "{colors.foglio}"
    typography: "{typography.title}"
    rounded: "{rounded.md}"
    height: "52px"
    padding: "0 20px"
  button-primary-active:
    backgroundColor: "{colors.inchiostro-scuro}"
  button-secondary:
    backgroundColor: "{colors.foglio}"
    textColor: "{colors.grafite}"
    rounded: "{rounded.md}"
    height: "48px"
    padding: "0 16px"
  input:
    backgroundColor: "{colors.foglio}"
    textColor: "{colors.grafite}"
    typography: "{typography.campo}"
    rounded: "{rounded.md}"
    height: "52px"
    padding: "0 14px"
  cella-pianta:
    backgroundColor: "{colors.foglio}"
    textColor: "{colors.grafite-tenue}"
    typography: "{typography.dato}"
    rounded: "{rounded.sm}"
    size: "44px"
  cella-pianta-misurata:
    backgroundColor: "{colors.inchiostro-velato}"
    textColor: "{colors.inchiostro}"
---

# Design System: FastLab

## 1. Overview

**Creative North Star: "Il quaderno di campo, a tasti grandi"**

FastLab è un quaderno di campo. Fondo bianco, testo grafite scuro, un solo verde per ciò che si tocca o che è stato scelto. Ogni schermata mostra poche cose grandi: tasti da toccare col pollice, e tutto il resto dietro un tasto, in un pannello dal basso o in una tendina. Il ritmo nasce dallo spazio e dalla dimensione dei tasti, non da riquadri fitti, ombre o colori.

La densità è bassa e pensata per il pollice: in serra si lavora in piedi, di fretta, con una mano. Bersagli di almeno 44 px (i tasti grandi sono molto più alti), campi alti 52 px, azione principale grande in fondo. Tema **solo chiaro**: la scena tipica è una serra luminosa a mezzogiorno, quindi il contrasto è deciso (grafite su bianco oltre 15:1) e i grigi chiari per il testo sono vietati.

Il sistema rifiuta, con le parole di PRODUCT.md: l'**app "startup" colorata** (gradienti, illustrazioni, animazioni ovunque), l'**app "verde ecologica" cliché** (foglioline, verde acceso dappertutto), il **gestionale aziendale** (tabelle grigie, menu infiniti) e il **foglio Excel** (griglie fitte di celle tutte uguali).

**Key Characteristics:**
- Fondo bianco, testo grafite, un solo verde come accento.
- Un solo carattere, Figtree, per tutta l'app; i numeri hanno cifre tabellari, tutte della stessa larghezza.
- Le pagine sono tasti grandi; i dettagli stanno in pannelli dal basso (da leggere) e in tendine (da compilare).
- Piatto: la profondità viene da toni di grigio chiaro e linee; ombre solo per ciò che galleggia.
- Un avviso si vede, ma non urla: un numero ambra su un tasto, mai un riquadro.
- Movimento solo per segnalare uno stato, 150–200 ms.

## 2. Colors: bianco e verde

Il contrasto tra fondo bianco e testo grafite è l'identità; il verde segna ciò che si tocca o che è scelto; tutto il resto è stato. I valori sono in `src/index.css` (i token), non altrove.

### Primary
- **Verde** (`#0f7a5e`): pulsante principale, scelta selezionata, focus, link, piante già misurate nella griglia, esito "salvato". **Verde scuro** (`#0b6650`) per lo stato premuto; **verde velato** (`#e6f4ee`) come fondo delle selezioni e delle celle misurate. Su bianco il verde supera 5:1.

### Neutral
- **Carta e foglio** (`#ffffff`): fondo di pagine, campi e pannelli. Mai un altro bianco.
- **Carta ombra** (`#f4f5f6`): fondo dei tasti grandi, delle righe aperte e dei riquadri.
- **Riga** (`#e6e9ea`): linee divisorie sottili. **Riga forte** (`#c9d1ce`): separatori più marcati.
- **Riga controllo** (`#788884`): bordo a riposo di campi, caselle e interruttori, che devono restare visibili sotto il sole (≥ 3:1).
- **Grafite** (`#17211e`): tutto il testo principale e i valori. Mai nero puro.
- **Grafite tenue** (`#52615c`): testo secondario, unità, aiuti, riassunti. È il grigio più chiaro ammesso per il testo (≥ 6:1).

### Semantic
- **Attenzione** (`#8a5a00`, velato `#fdf3df`): avvisi non bloccanti (dati mancanti, valore fuori dal gruppo, "non oggi"). Sui tasti è un numero ambra in un cerchio.
- **Errore** (`#b42318`, scuro `#912018`, velato `#fdecea`): salvataggio fallito, campo non valido, azioni distruttive.
- **Registrato** è lo stesso verde: l'esito "salvato ✓".

### Colori dei dati
Dentro i grafici (legenda e immagine PNG comprese) otto trattamenti non si leggono con un solo colore: esiste una **tavolozza dei dati** di otto colori in ordine fisso, definita da `COLORI_SERIE` in `src/domain/grafico.ts` e verificata da `src/tema.test.ts` (almeno 3:1 sul bianco). Vive solo lì.

| Posto | Colore | Esadecimale | Marcatore |
|---|---|---|---|
| 1 | petrolio | `#0e7490` | cerchio |
| 2 | arancio | `#c2410c` | quadrato |
| 3 | viola | `#6d28d9` | triangolo |
| 4 | ocra | `#a16207` | rombo |
| 5 | magenta | `#be185d` | triangolo in giù |
| 6 | blu | `#2563eb` | croce |
| 7 | rosso | `#b91c1c` | x |
| 8 | prugna | `#86198f` | pentagono |

- **Il colore segue il trattamento, non il filtro**: il posto è l'indice del trattamento nella configurazione.
- **Dal nono trattamento in poi** niente colore generato: linea grafite tenue tratteggiata, con marcatore ed etichetta.
- **Mai solo colore**: ogni serie ha un marcatore e una voce di legenda (la legenda si apre con il tasto «Legenda»).
- **Le serie di riferimento** (la media accanto a una pianta cercata) sono sottili, tratteggiate e al 40%.
- **Testi in grafite**: tacche, etichette e legenda non prendono il colore della serie.
- **Niente verde, niente colori di stato** nei grafici.
- **Esadecimali nel disegno**: un SVG trasformato in immagine non legge le variabili CSS; i colori del grafico sono scritti in esadecimale e commentati col token d'origine.

### Named Rules
**La regola del verde unico.** Il verde copre poco di una schermata: pulsante principale, selezione, focus. Se due elementi verdi competono, uno è sbagliato.

**La regola del non solo colore.** Ogni stato comunicato dal colore ha anche testo, icona o forma: un avviso sul tasto ha il numero e un testo per i lettori di schermo; la cella misurata ha il ✓.

## 3. Typography

**Un solo carattere: Figtree Variable** (con system-ui, sans-serif), pacchetto `@fontsource-variable/figtree`, peso variabile 300–900. I file arrivano con l'app, niente CDN. Vale per tutta l'applicazione: interfaccia, numeri, grafici e immagini PNG dei grafici (il file `figtree-latin-wght-normal` è incorporato nel disegno).

**I numeri** (etichette delle piante, valori, date, ore, codici) usano `font-variant-numeric: tabular-nums`: le cifre hanno la stessa larghezza e restano in colonna. La classe `.font-mono` ormai vuol dire solo questo.

**Glifi di sistema.** Mancano nel font e arrivano dal sistema: →, ✓, ≤, ≥, ⁻, ⋯, ✎, ▲, ▼ e la µ.

### Hierarchy
- **Numero pianta** (600, 2.25rem, 1.1, cifre tabellari): l'etichetta della pianta in testa alla scheda e alla misura. L'unico testo grande di una schermata di campo.
- **Headline** (650, 1.5rem, 1.2): titolo di pagina nella barra in alto.
- **Title** (600, 1.125rem, 1.3): nome sui tasti, titoli dei pannelli e delle tendine.
- **Body** (400, 1rem, 1.5): testo corrente. Righe di prosa entro 65ch.
- **Campo** (500, 1.25rem, cifre tabellari): il testo digitato nei campi.
- **Dato** (450, 0.9375rem, cifre tabellari): valori, contatori, riassunti sotto un nome, date e ore.
- **Label** (550, 0.8125rem, +0.04em): etichette dei campi e intestazioni di gruppo.

### Named Rules
**La regola del dato in colonna.** Ogni numero che si confronta con altri usa le cifre tabellari.

**La regola del grande unico.** In una schermata di campo c'è un solo testo grande: il numero della pianta.

## 4. Elevation

Piatto. La profondità si ottiene con i toni (bianco, grigio chiaro) e con linee di 1 px, mai con ombre a riposo. Le ombre esistono solo per ciò che galleggia e scompare: pannelli dal basso, menu, dialoghi, toast.

- **Galleggiante** (`--ombra-galleggiante`): menu, popover, toast.
- **Dialogo** (`--ombra-dialogo`) sopra un velo (`--velo`): dialoghi di conferma e pannelli dal basso.

**La regola della pagina piatta.** Niente ombre su tasti, righe, pulsanti o campi.

## 5. Components

### Tasti grandi (signature)
La forma di ogni scelta: la home dell'esperimento, Oggi, l'indice delle Impostazioni, la scheda pianta, le schede degli esperimenti.
- **Forma:** angoli 24px, fondo carta ombra, altezza minima 108px (le schede degli esperimenti 88px), icona da 28px in alto e nome sotto in Title; premuto si rimpicciolisce appena (`scale .97`, 150 ms, niente con `prefers-reduced-motion`).
- **Riassunto:** sotto il nome, una riga in Dato grafite tenue (es. «56 piante, 8 trattamenti»). Lunga che sia, va a capo: niente testo tagliato.
- **Avviso:** un numero ambra in un cerchio in alto a destra, con il testo per i lettori di schermo («2 dati mancanti»). Con 0 non c'è nulla.
- **Griglia:** due colonne con 12px di spazio. Un tasto o apre una pagina (link) o apre un pannello (bottone con `aria-haspopup="dialog"`).

### Pannelli dal basso
Per leggere o scegliere senza lasciare la pagina: ultimi valori, storia, dati pianta, foto, valore mostrato nell'elenco piante, dettaglio di un esperimento. Salgono dal basso sopra un velo, hanno un titolo e «Chiudi» sempre raggiungibile, scorrono se sono alti. Aprirne uno aggiunge una voce alla cronologia: il tasto indietro del telefono lo chiude. Non si usano per i campi da compilare (con la tastiera aperta si coprirebbero).

### Tendine (Espandibile)
Per ciò che si compila o si conferma: le quattro scelte di Esporta, Riepilogo, Pesate e Calcolatore nelle sessioni. Una riga alta almeno 56px con titolo, un riassunto sotto e una freccia; chiusa di partenza. Il problema di una scelta chiusa si legge sotto il riassunto, in ambra: una tendina chiusa non nasconde un errore.

### Buttons
- **Primary:** verde, testo bianco, Title 600, altezza 52px, larghezza piena nelle barre d'azione. Uno solo per schermata.
- **Pressed / Focus:** premuto → verde scuro, 150 ms; focus con anello di 2px verde a 2px di distanza.
- **Disabled:** carta ombra con testo grafite tenue.
- **Secondary:** foglio con bordo riga controllo, altezza 48px. **Ghost:** solo testo verde, altezza 44px, per azioni minori.
- **Distruttivo:** testo errore su foglio con bordo errore; pieno errore solo nel pulsante di conferma di un dialogo.

### Inputs / Fields
Foglio, bordo riga controllo 1px, angoli 12px, altezza 52px, testo in Campo; label sopra, unità a destra in grafite tenue. Focus: bordo verde e anello di 3px verde velato. Errore: bordo errore e messaggio con icona, `aria-invalid`. Fuori intervallo: bordo e messaggio ambra, non blocca.

### Navigation
- **Barra in alto:** fissa, bianca con linea riga, altezza 56px; freccia indietro (44px), titolo Headline su due righe al massimo, coda d'invio, tasto casa.
- **Barra d'azione in basso:** nelle schermate di campo; contiene il pulsante principale.

### Griglia delle piante
Celle quadrate di 44px, etichetta in Dato, angoli 6px. Da misurare: foglio con bordo riga. Misurata: verde velato con ✓ e, con più misure, «×2». Stati sempre anche a testo.

### Toast
Fondo grafite, testo bianco, angoli 12px, in basso sopra la barra d'azione; «salvato ✓» in verde chiaro.

## 6. Do's and Don'ts

### Do:
- **Do** usare bianco per i fondi e grafite per il testo; carta ombra per tasti e righe aperte.
- **Do** fare di ogni scelta un tasto grande; mettere i dettagli di lettura in un pannello e i campi in una tendina.
- **Do** scrivere numeri e codici con cifre tabellari, nello stesso Figtree del resto.
- **Do** dare a ogni stato anche un testo o un'icona, non solo un colore.
- **Do** colorare le serie dei grafici solo con la tavolozza dei dati, e dare a ognuna marcatore e voce di legenda.
- **Do** mettere l'azione principale in una barra in basso, raggiungibile col pollice.
- **Do** tenere ogni testo lungo (nomi di trattamento, di esperimento) a capo e leggibile a 320px.
- **Do** limitare il movimento a 150–200 ms e rispettare `prefers-reduced-motion`; la schermata d'avvio è l'unica eccezione (circa 2 s alla prima apertura della sessione, con il marchio fermo se il movimento è ridotto).

### Don't:
- **Don't** fare un'app "startup" colorata: niente gradienti, illustrazioni, animazioni ovunque.
- **Don't** usare i colori dei dati fuori dai grafici, né verde o colori di stato dentro.
- **Don't** fare l'app "verde ecologica" cliché: niente foglioline né verde acceso dappertutto.
- **Don't** somigliare a un gestionale (tabelle grigie, menu infiniti) né a un foglio Excel (griglie fitte, bersagli sotto i 44px).
- **Don't** usare ombre a riposo su tasti, righe o campi.
- **Don't** usare grigi più chiari di grafite tenue per il testo.
- **Don't** usare il nero puro né il tema scuro: FastLab è solo chiaro.
- **Don't** usare bordi laterali colorati come accento.
- **Don't** usare un dialogo dove basta un messaggio in linea; i dialoghi sono per conferme distruttive e uscite con dati non salvati.
- **Don't** mettere campi da compilare in un pannello dal basso.
- **Don't** usare trattini lunghi nei testi dell'interfaccia.
