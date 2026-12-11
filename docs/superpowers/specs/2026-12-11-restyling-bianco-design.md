# Restyling FastLab: bianco, tasti grandi, pannelli

Data: 11/12/2026. Ramo: `claude/restyling-bianco` (da `master`, 5e4808b).

## Perché

Molte schermate sono confusionarie, con troppe informazioni a vista, e il tema verde scuro non piace. Si vuole
un'app bianca, più dinamica, con tasti grandi da premere e contenuti che compaiono quando servono.

## Obiettivi

- Sfondo bianco, verde come unico colore d'azione.
- Poche cose a vista; il resto in pannelli che salgono dal basso.
- Spazio per funzioni future: una funzione nuova è un tasto o una voce in più, senza ridisegnare le schermate.

## Fuori

- Nessuna funzione nuova (le idee stanno in `docs/idee-future.md`). Nessun QR sui vasi.
- Nessun cambiamento ai dati, al database, ai ruoli, all'export Excel (colonne e fogli), alla coda d'invio.
- Nessuna apertura ad altri laboratori (accessi e dati restano come sono).
- Le correzioni all'avvio con server fermo (messaggio e "Riprova", copia oltre i 7 giorni): lavoro a parte.

Fallisce, anche se funziona, se: un giro di misura chiede più tocchi di oggi per ogni pianta; un problema sui dati
resta nascosto; gli avvisi diventano molesti.

## Approcci considerati

| Struttura | Pro | Contro |
|---|---|---|
| A. Tendine in una colonna | Ordinata, vicina a oggi | Poco dinamica |
| **B. Tasti grandi e pannelli (scelta dall'utente)** | Dinamica, poco a vista, estendibile | Un tocco in più per leggere |
| C. Linguette e tasto + | Poco scorrimento | Azioni nascoste |

Come costruirla (decisione del costruttore, non dell'utente): si cambiano i token di colore e si riorganizzano le
schermate esistenti; niente riscrittura dell'interfaccia.

## Aspetto

- Token in `src/index.css`, in un punto solo (`:root`), così un tema scuro potrà tornare come opzione.
  `color-scheme: light`. Riferimento delle bozze: fondo `#ffffff`, superfici dei tasti `#f4f5f6`, testo `#17211e`,
  testo tenue `#52615c`, verde `#0f7a5e` (premuto `#0b6650`, velato `#e6f4ee`). Contrasti WCAG 2.2 AA: testo 4.5:1,
  bordi dei controlli e icone 3:1.
- Il verde è sia "ciò che si tocca" sia "salvato": lo stato salvato ha sempre anche il segno ✓ o il testo.
- Un solo carattere nuovo in tutte le pagine, anche avvio e grafici (Figtree, richiesta dell'utente del 2026-12-11). Icone Lucide a linea (le emoji nelle bozze erano segnaposto). Le icone degli strumenti
  restano quelle di oggi.
- Colori dei grafici (`src/domain/grafico.ts`, usati anche nell'immagine PNG): fondo bianco, otto serie leggibili
  su bianco (3:1), con le forme dei punti di oggi.
- `public/manifest.webmanifest`, `meta theme-color` e schermata d'avvio in `index.html`: bianco. Icona dell'app e
  logo invariati.

## Movimento

- I pannelli scorrono dal basso, i tasti reagiscono al tocco. Nessun'altra animazione.
- `prefers-reduced-motion`: niente scorrimenti.
- Schermata d'avvio circa 1 secondo (`DURATA_MINIMA_MS` in `src/lib/splash.ts`, oggi 2000), con le animazioni di
  `index.html` accorciate di conseguenza. Il tocco la chiude, come oggi.

## Navigazione

- La barra in basso (`NavEsperimento`) sparisce da tutta l'app. In alto: freccia indietro e, dentro un esperimento,
  un tasto "casa" che porta alla home dell'esperimento. Il tasto casa rispetta le conferme di uscita con modifiche
  non salvate, come la freccia.
- **Regola:** un tasto con più scelte apre un pannello; con una sola apre la pagina.
- Pannello: chiusura toccando fuori, con Esc e con "Chiudi"; focus dentro il pannello e poi di nuovo sul tasto.
  Un componente solo, riusato ovunque.

### Home dell'esperimento

Nome, riga di stato (piante, in corso o concluso), poi i tasti:

| Tasto | Apre | Contenuto |
|---|---|---|
| Nuova misura (grande, verde) | pannello | data di rilievo, ordine del giro, strumenti con "ultima volta" |
| Oggi | pagina | |
| Piante | pagina | |
| Dati | pannello | Grafici, Ultime misure, Esporta Excel |
| Diario e foto | pannello | Nuova nota, Scatta una foto, Diario, Galleria |
| Laboratorio | pannello | Pesatura, Taratura e stress idrico |
| Altro | pannello | Impostazioni, Catalogo strumenti |

- Un giro a metà si vede sul tasto "Nuova misura" ("Termometro, 12 di 56").
- "Ultime misure" non è più nella home: dentro "Dati", ogni strumento porta al suo grafico.
- Un lettore non ha "Nuova misura", né le voci che scrivono: legge una riga "Sola lettura".
- Le pagine `/misura`, `/laboratorio` e `/altro` restano (link, frecce indietro) con le stesse voci dei pannelli,
  scritte una volta sola.

### Giro di misura

Scelto lo strumento si apre la **mappa delle piante** (la griglia di `GrigliaPiante`): fatte, incomplete e da fare,
con "Prima da fare" in basso per partire con un tocco. Poi la schermata di misura con **tutti i campi dello
strumento insieme**: pianta, trattamento, progresso, campi, Salva. La griglia resta raggiungibile dalla sua icona.

- Il passaggio da una pianta alla successiva non cambia: nessun ritorno alla mappa fra una pianta e l'altra.
- Il collegamento diretto a una pianta (dalla sua scheda) salta la mappa.

## Le altre schermate

| Schermata | Cosa cambia |
|---|---|
| Esperimenti | schede grandi: nome e una riga di stato; il resto nel menu ⋯ |
| Scheda pianta | numero e trattamento, "Misura", poi tasti: Ultimi valori, Storia, Dati pianta, Nota, Foto. Scelta dall'utente rispetto a "tutto in una pagina". Nei pannelli c'è tutto quello di oggi: in Ultimi valori la variazione, la media del trattamento, "fuori dal gruppo" e le misure mancanti |
| Elenco piante | la scelta del valore mostrato va dietro un tasto filtro |
| Dataset | grafico in primo piano; legenda e tabella si aprono a richiesta |
| Oggi | strumenti come tasti; "Da sistemare" resta a vista |
| Esporta | ogni scelta (cosa, piante, periodo, come) in una tendina chiusa con il riassunto della scelta |
| Impostazioni | indice a tasti; le sezioni cambiano solo aspetto |
| Sessione di Pesatura e di Taratura | riepilogo e calcolatore dietro tasti; l'azione principale a vista |
| Pesata (dettatura), Modifica misura, Diario, Foto, Catalogo, creazione guidata, Accedi, Registrati, Inviti | solo aspetto |

## Avvisi (visibili ma non molesti)

- Un puntino o un numero ambra sul tasto interessato (Oggi; sulla scheda pianta, il tasto Ultimi valori quando
  mancano misure). Nessuna finestra che si apre da sola.
- Senza rete e misure da inviare: una riga sottile in alto, come oggi.
- Rosso solo quando un dato rischia di non essere salvato.
- Conferme di salvataggio, avviso di valore anomalo ed errori restano dove sono.
- Mai solo colore: numero, segno o testo accanto, e testo per i lettori di schermo.

## Documenti

`DESIGN.md` si riscrive sul nuovo stile (oggi descrive ancora il vecchio tema). `PRODUCT.md` resta valido.

## Consegna a tappe

1. Bianco e verde: token, grafici, avvio, manifest.
2. Home, pannelli, navigazione senza barra, mappa nel giro.
3. Le altre schermate e `DESIGN.md`.

Dopo ogni tappa l'utente prova dal telefono su un'anteprima. Online (produzione) solo con il suo sì esplicito.

## Verifica

Test esistenti aggiornati dove cambiano navigazione e testi, `tsc`, build, `test:sw`, `test:bundle`, e prova nel
browser a misura di telefono con dati finti.

## Lasciato al costruttore

Spaziature, raggi, durata esatta delle animazioni, tinte delle serie dei grafici, nomi dei componenti.
