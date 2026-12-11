import type { FasePesata } from '../domain/pesatura/sequenza'
import type { SessionePesatura, TipoAnalisi } from '../domain/pesatura/tipi'

const parte = encodeURIComponent

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Vero se l'id preso da un percorso è un uuid (gli id di esperimenti e misure lo sono): con altro il database darebbe
 * un errore di formato, non "non trovato".
 */
export const eUuid = (id: string): boolean => UUID.test(id)

/** Home di un esperimento: la striscia "Nuova misura" e le icone delle sezioni. */
export const percorsoHome = (espId: string) => `/esperimenti/${parte(espId)}`

/** Da qui si fa una nuova misura: la scelta dello strumento. */
export const percorsoNuovaMisura = (espId: string) => `${percorsoHome(espId)}/misura`

/** La mappa delle piante di un giro: si apre scelto lo strumento. */
export const percorsoMappaGiro = (espId: string, strumentoId: string) => `${percorsoNuovaMisura(espId)}/${parte(strumentoId)}`

/** La misura di una pianta con uno strumento, nel giro sequenziale. */
export const percorsoMisuraPianta = (espId: string, strumentoId: string, piantaId: string) =>
  `${percorsoNuovaMisura(espId)}/${parte(strumentoId)}/${parte(piantaId)}`

/** La fine del giro di uno strumento: riepilogo e piante che mancano. */
export const percorsoFineGiro = (espId: string, strumentoId: string) =>
  `${percorsoNuovaMisura(espId)}/${parte(strumentoId)}/fine`

/** Oggi: gli strumenti con il progresso del giorno e i valori da sistemare. */
export const percorsoOggi = (espId: string) => `${percorsoHome(espId)}/oggi`

/** I parametri di una vista (filtri del Dataset, scelte di Esporta) da mettere in coda a un percorso. */
function coda(ricerca: string | URLSearchParams | undefined): string {
  const testo = (typeof ricerca === 'string' ? ricerca : ricerca?.toString() ?? '').replace(/^\?/, '')
  return testo === '' ? '' : `?${testo}`
}

/** Il Dataset: i grafici. `ricerca` sono i filtri nella URL (`s`, `p`, `t`, `f`, `per`, `cerca`). */
export const percorsoDataset = (espId: string, ricerca?: string | URLSearchParams) => `${percorsoHome(espId)}/dataset${coda(ricerca)}`

/** Esporta Excel. `ricerca` sono le scelte iniziali, per esempio quelle di "Scarica questa vista" dal Dataset. */
export const percorsoEsporta = (espId: string, ricerca?: string | URLSearchParams) => `${percorsoHome(espId)}/esporta${coda(ricerca)}`

/** Il Diario: le note e i promemoria dell'esperimento. */
export const percorsoDiario = (espId: string) => `${percorsoHome(espId)}/diario`

/**
 * Lo stato di navigazione con cui si arriva al Diario da un'altra pagina (Oggi, la scheda della pianta). Vive nella
 * rotta e non in un parametro: un ricaricamento non deve riaprire da solo un editor, e la bozza a metà ha la precedenza.
 */
export interface ArrivoDiario {
  /** La nota da mostrare aperta nell'elenco (dal promemoria di Oggi e dalla storia della pianta). */
  apriNota?: string
  /** Apre una nota nuova già collegata a questa pianta (dalla scheda della pianta). */
  nuovaPerPianta?: string
  /** Apre una nota nuova, non collegata a niente (dal pannello della home). */
  nuova?: boolean
  /** Dove tornare dopo il salvataggio o l'annullamento della nota nuova (la scheda da cui si è partiti). */
  ritorno?: string
}

/**
 * Lo stato di arrivo al Diario, letto da `location.state` (che può essere qualunque cosa: la cronologia del browser
 * lo conserva). Si tengono solo i testi, e un ritorno solo se resta dentro l'esperimento: la scheda da cui si è partiti.
 */
export function leggiArrivoDiario(stato: unknown, espId: string): ArrivoDiario {
  if (typeof stato !== 'object' || stato === null) return {}
  const { apriNota, nuovaPerPianta, nuova, ritorno } = stato as Record<string, unknown>
  const arrivo: ArrivoDiario = {}
  if (typeof apriNota === 'string') arrivo.apriNota = apriNota
  if (nuova === true) arrivo.nuova = true
  if (typeof nuovaPerPianta === 'string') arrivo.nuovaPerPianta = nuovaPerPianta
  if (typeof ritorno === 'string' && ritorno.startsWith(`${percorsoHome(espId)}/`)) arrivo.ritorno = ritorno
  return arrivo
}

/** La pagina Altro: ciò che serve di rado, le stesse voci del pannello della home. */
export const percorsoAltro = (espId: string) => `${percorsoHome(espId)}/altro`

/** La galleria delle foto dell'esperimento. */
export const percorsoGalleria = (espId: string) => `${percorsoHome(espId)}/foto`

/** Elenco delle piante di un esperimento. */
export const percorsoPiante = (espId: string) => `${percorsoHome(espId)}/piante`

/** Scheda di una pianta. */
export const percorsoPianta = (espId: string, piantaId: string) => `${percorsoPiante(espId)}/${parte(piantaId)}`

/** Le pagine delle Impostazioni (Piano E, Task E10): ognuna ha il suo segmento nel percorso. */
export const SEZIONI_IMPOSTAZIONI = ['generale', 'trattamenti', 'piante', 'strumenti', 'fenologia', 'spazio', 'persone'] as const
export type SezioneImpostazioni = (typeof SEZIONI_IMPOSTAZIONI)[number]

export const eSezioneImpostazioni = (v: unknown): v is SezioneImpostazioni =>
  typeof v === 'string' && (SEZIONI_IMPOSTAZIONI as readonly string[]).includes(v)

/**
 * Impostazioni di un esperimento: senza `sezione` l'indice, una riga per pagina; con `sezione` quella pagina
 * (configurazione a esperimento avviato, spazio, persone).
 */
export const percorsoImpostazioni = (espId: string, sezione?: SezioneImpostazioni) =>
  `${percorsoHome(espId)}/impostazioni${sezione ? `/${sezione}` : ''}`

/** Modifica di una misura già registrata. */
export const percorsoModificaMisura = (espId: string, misuraId: string) => `${percorsoHome(espId)}/misure/${parte(misuraId)}`

/**
 * Lo stato di navigazione con cui una pagina apre una misura (la storia della pianta, i valori da sistemare di Oggi):
 * la modifica sa di poter tornare indietro, alla pagina da cui si arriva. `daScheda` ha il nome della prima che lo
 * usa; vale per ogni pagina di provenienza.
 */
export interface ArrivoMisura { daScheda?: boolean }

/** Il catalogo degli strumenti, condiviso tra tutti gli esperimenti. */
export const percorsoCatalogo = '/catalogo'

/** Il Laboratorio: le pagine degli strumenti di laboratorio (la Pesatura e la Taratura). */
export const percorsoLaboratorio = (espId: string) => `${percorsoHome(espId)}/laboratorio`

/** La Pesatura: le pesate in corso e quelle completate. */
export const percorsoPesatura = (espId: string) => `${percorsoLaboratorio(espId)}/pesatura`

/** Una nuova pesata; con `daSessioneId` ("Ripeti") parte già compilata come quella pesata (nel parametro `da`). */
export const percorsoNuovaSessione = (espId: string, daSessioneId?: string) =>
  `${percorsoPesatura(espId)}/nuova${daSessioneId ? `?da=${parte(daSessioneId)}` : ''}`

/** Una sessione di pesata: i campioni e i risultati. */
export const percorsoSessione = (espId: string, sessioneId: string) => `${percorsoPesatura(espId)}/${parte(sessioneId)}`

/**
 * La pesata di una fase (per esempio fresco, turgido, secco) di una sessione. Con `da` parte da quel campione e da
 * quella replica (dal riepilogo della sessione) invece che dal primo peso che manca.
 */
export const percorsoPesata = (
  espId: string, sessioneId: string, fase: FasePesata, da?: { campione: string; replica: number },
) => {
  const base = `${percorsoSessione(espId, sessioneId)}/pesa/${parte(fase)}`
  return da ? `${base}?campione=${parte(da.campione)}&replica=${da.replica}` : base
}

/** La Taratura (vasi e stress idrico): l'elenco delle sessioni. */
export const percorsoTaratura = (espId: string) => `${percorsoLaboratorio(espId)}/taratura`

/** Una nuova sessione di Taratura; con `daSessioneId` ("Ripeti") parte già compilata come quella (nel parametro `da`). */
export const percorsoNuovaTaratura = (espId: string, daSessioneId?: string) =>
  `${percorsoTaratura(espId)}/nuova${daSessioneId ? `?da=${parte(daSessioneId)}` : ''}`

/** Una sessione di Taratura: le letture dei vasi e i risultati. */
export const percorsoSessioneTaratura = (espId: string, sessioneId: string) => `${percorsoTaratura(espId)}/${parte(sessioneId)}`

/** La pesata di una fase di una sessione di Taratura. Con `da` parte da quel campione e da quella replica. */
export const percorsoPesataTaratura = (
  espId: string, sessioneId: string, fase: FasePesata, da?: { campione: string; replica: number },
) => {
  const base = `${percorsoSessioneTaratura(espId, sessioneId)}/pesa/${parte(fase)}`
  return da ? `${base}?campione=${parte(da.campione)}&replica=${da.replica}` : base
}

/** Dove sta una sessione: la Taratura per i vasi, la Pesatura per gli altri tipi. */
export const percorsoDellaSessione = (espId: string, s: Pick<SessionePesatura, 'id' | 'tipo'>) =>
  s.tipo === 'vasi' ? percorsoSessioneTaratura(espId, s.id) : percorsoSessione(espId, s.id)

/** Dove sta la pesata di una fase di una sessione: come `percorsoDellaSessione`. */
export const percorsoDellaPesata = (
  espId: string, s: Pick<SessionePesatura, 'id' | 'tipo'>, fase: FasePesata, da?: { campione: string; replica: number },
) => (s.tipo === 'vasi' ? percorsoPesataTaratura(espId, s.id, fase, da) : percorsoPesata(espId, s.id, fase, da))

/** L'elenco delle sessioni di un tipo: la Taratura per i vasi, la Pesatura per gli altri. */
export const percorsoElencoDi = (espId: string, tipo: TipoAnalisi) =>
  tipo === 'vasi' ? percorsoTaratura(espId) : percorsoPesatura(espId)
