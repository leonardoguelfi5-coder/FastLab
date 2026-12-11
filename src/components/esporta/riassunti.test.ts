import { describe, expect, it } from 'vitest'
import { riassunti } from '@/components/esporta/riassunti'
import { scelteDaScelta, type ScelteUi } from '@/components/esporta/scelteUi'
import { SCELTA_TUTTO } from '@/domain/export/scelte'
import type { ConfigEsperimento } from '@/domain/tipi'

const config = {
  strumenti: ['SPAD', 'Altezza', 'Metro'].map((nome, i) => ({ id: `s${i}`, nome, ordine: i, archiviato: false })),
  trattamenti: [{ id: 't1', ordine: 0 }, { id: 't2', ordine: 1 }],
  piante: ['35', '36', '37', '38', '39'].map((etichetta, i) => ({ id: `p${i}`, etichetta, ordine: i })),
} as unknown as ConfigEsperimento

const con = (cambio: Partial<ScelteUi>) => riassunti(config, { ...scelteDaScelta(SCELTA_TUTTO, config), ...cambio })

describe('i riassunti delle scelte di Esporta', () => {
  it('Cosa', () => {
    expect(con({}).cosa).toBe('Tutti gli strumenti')
    expect(con({ strumenti: ['s0', 's1'] }).cosa).toBe('SPAD, Altezza')
    expect(con({ strumenti: [] }).cosa).toBe('Niente')
    const tanti = { ...config, strumenti: [...config.strumenti, { ...config.strumenti[0]!, id: 's3', nome: 'Calibro', ordine: 3 }] }
    expect(riassunti(tanti, { ...scelteDaScelta(SCELTA_TUTTO, tanti), strumenti: ['s0', 's1', 's2'] }).cosa).toBe('3 strumenti')
  })

  it('Quali piante', () => {
    expect(con({}).piante).toBe('Tutte')
    expect(con({ modoPiante: 'trattamenti', trattamenti: ['t1', 't2'] }).piante).toBe('2 trattamenti')
    expect(con({ modoPiante: 'trattamenti', trattamenti: ['t1'] }).piante).toBe('1 trattamento')
    expect(con({ modoPiante: 'trattamenti', trattamenti: [] }).piante).toBe('Nessuna')
    expect(con({ modoPiante: 'piante', cercato: '35, 36' }).piante).toBe('35, 36')
    expect(con({ modoPiante: 'piante', cercato: '35, 36, 37, 38, 39' }).piante).toBe('5 piante')
    expect(con({ modoPiante: 'piante', cercato: '99' }).piante).toBe('Nessuna')
  })

  it('Periodo', () => {
    expect(con({}).periodo).toBe('Tutto')
    expect(con({ modoPeriodo: 'settimane', settimane: 4 }).periodo).toBe('Ultime 4 settimane')
    expect(con({ modoPeriodo: 'intervallo', da: '2026-03-01', a: '2026-03-10' }).periodo).toBe('Dal 01/03 al 10/03')
    expect(con({ modoPeriodo: 'intervallo', da: '2026-03-01', a: '' }).periodo).toBe('Date da scegliere')
  })

  it('Come', () => {
    expect(con({ come: { valori: true, medie: true, grafici: true, diario: false, info: false } }).come).toBe('valori, medie, grafici')
    expect(con({ come: { valori: false, medie: false, grafici: false, diario: false, info: false } }).come).toBe('Niente')
  })
})
