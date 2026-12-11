import type { ScelteUi } from '@/components/esporta/scelteUi'
import { cercaPiante, strumentiPerScelta } from '@/domain/dataset'
import type { ConfigEsperimento } from '@/domain/tipi'
import { eDataValida, formattaGiornoMese } from '@/lib/date'

/** Oltre queste, delle piante scritte a mano si dice solo quante sono. */
const PIANTE_PER_NOME = 4

/** La riga sotto il titolo di ogni scelta di Esporta, per leggerla senza aprirla. */
export function riassunti(config: ConfigEsperimento, ui: ScelteUi): { cosa: string; piante: string; periodo: string; come: string } {
  const strumenti = strumentiPerScelta(config)
  const scelti = strumenti.filter(s => ui.strumenti.includes(s.id))
  let cosa: string
  if (scelti.length === 0) cosa = 'Niente'
  else if (scelti.length === strumenti.length) cosa = 'Tutti gli strumenti'
  else cosa = scelti.length > 2 ? `${scelti.length} strumenti` : scelti.map(s => s.nome).join(', ')

  let piante = 'Tutte'
  if (ui.modoPiante === 'trattamenti') {
    const n = config.trattamenti.filter(t => ui.trattamenti.includes(t.id)).length
    piante = n === 0 ? 'Nessuna' : n === 1 ? '1 trattamento' : `${n} trattamenti`
  } else if (ui.modoPiante === 'piante') {
    const { trovate } = cercaPiante(config.piante, ui.cercato)
    piante = trovate.length === 0 ? 'Nessuna'
      : trovate.length > PIANTE_PER_NOME ? `${trovate.length} piante` : trovate.map(p => p.etichetta).join(', ')
  }

  let periodo = 'Tutto'
  if (ui.modoPeriodo === 'settimane') periodo = ui.settimane === 1 ? 'Ultima settimana' : `Ultime ${ui.settimane} settimane`
  else if (ui.modoPeriodo === 'intervallo') {
    periodo = eDataValida(ui.da) && eDataValida(ui.a) ? `Dal ${formattaGiornoMese(ui.da)} al ${formattaGiornoMese(ui.a)}` : 'Date da scegliere'
  }

  const come = (['valori', 'medie', 'grafici', 'diario', 'info'] as const).filter(c => ui.come[c]).join(', ') || 'Niente'
  return { cosa, piante, periodo, come }
}
