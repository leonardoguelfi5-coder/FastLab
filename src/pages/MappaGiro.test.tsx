import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'

// Vera pagina e vera cache: si finge solo il livello API.
vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/api/auth', () => ({ accedi: vi.fn(), registrati: vi.fn(), esci: vi.fn(), useSessione: vi.fn() }))
vi.mock('@/api/inviti', () => ({ sonoAdmin: vi.fn(), listaInviti: vi.fn(), creaInvito: vi.fn(), revocaInvito: vi.fn() }))
vi.mock('@/api/esperimenti', () => ({ listaEsperimenti: vi.fn(), caricaConfig: vi.fn() }))
vi.mock('@/api/misure', () => ({
  misureDelGiorno: vi.fn(), misurePianta: vi.fn(), caricaMisura: vi.fn(), salvaMisura: vi.fn(), eliminaMisura: vi.fn(),
  ultimaMisuraPerStrumento: vi.fn(),
}))
vi.mock('@/api/persone', () => ({ ruoloIn: vi.fn(), membriDi: vi.fn() }))

import { useSessione } from '@/api/auth'
import { sonoAdmin } from '@/api/inviti'
import { caricaConfig } from '@/api/esperimenti'
import { misureDelGiorno, misurePianta } from '@/api/misure'
import { ruoloIn } from '@/api/persone'
import { bozzaHydrochar } from '@/domain/modelli/hydrochar'
import { SEMI_CATALOGO } from '@/domain/modelli/semi'
import type { ConfigEsperimento, Misura } from '@/domain/tipi'
import { dimenticaLettureInAnticipo } from '@/lib/letturaInAnticipo'
import { SOLO_LETTURA_MISURE } from '@/lib/ruoli'
import { useCampoStore } from '@/store/campo'
import { MappaGiro } from './MappaGiro'

const SESSIONE = { user: { id: 'io', email: 'io@example.it' } } as Session
const OGGI = '2026-10-28'
let config: ConfigEsperimento

const strumento = (nome = 'SPAD') => config.strumenti.find(s => s.nome === nome)!
const idPianta = (n: number) => config.piante.find(p => p.etichetta === String(n))!.id

function misura(n: number, parziale = false): Misura {
  const s = strumento()
  const valori: Misura['valori'] = {}
  for (const sp of s.parametri) {
    const p = config.parametri.find(x => x.id === sp.parametro_id)!
    valori[p.id] = Array.from({ length: p.n_letture }, () => 40)
    if (parziale) break
  }
  return { id: `m${n}`, pianta_id: idPianta(n), strumento_id: s.id, data_rilievo: OGGI, ora: '09:12', valori }
}
const misure = (quante: number) => Array.from({ length: quante }, (_, i) => misura(i + 1))

function Posizione() {
  const { pathname, state } = useLocation()
  return <p data-testid="posizione" data-stato={JSON.stringify(state)}>{pathname}</p>
}

function apri(strumentoId = strumento().id, prima?: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[...(prima ? [prima] : []), `/esperimenti/E/misura/${strumentoId}`]} initialIndex={prima ? 1 : 0}>
        <Routes>
          <Route path="/esperimenti/:espId/misura/:strumentoId" element={<MappaGiro />} />
          <Route path="*" element={<Posizione />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

const griglia = () => screen.findByRole('group', { name: 'Piante del giro' })
const posizione = () => screen.getByTestId('posizione').textContent

beforeEach(() => {
  vi.clearAllMocks()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 9, 28, 10, 0))
  localStorage.clear()
  useCampoStore.setState({ stato: {} })
  dimenticaLettureInAnticipo()
  config = bozzaHydrochar(SEMI_CATALOGO)
  config.esperimento.id = 'E'
  vi.mocked(useSessione).mockReturnValue({ sessione: SESSIONE, caricamento: false })
  vi.mocked(sonoAdmin).mockResolvedValue(false)
  vi.mocked(caricaConfig).mockResolvedValue(config)
  vi.mocked(misureDelGiorno).mockResolvedValue([])
  vi.mocked(misurePianta).mockResolvedValue([])
  vi.mocked(ruoloIn).mockResolvedValue('proprietario')
})
afterEach(() => vi.useRealTimers())

describe('MappaGiro', () => {
  it('ha il nome dello strumento, "34 di 56 fatte" e la griglia', async () => {
    vi.mocked(misureDelGiorno).mockResolvedValue(misure(34))
    apri()
    expect(await screen.findByText('34 di 56 fatte')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'SPAD' })).toBeInTheDocument()
    expect(within(await griglia()).getAllByRole('button')).toHaveLength(56)
  })

  it('conta le incomplete', async () => {
    // Uno strumento con più parametri: la pianta con uno solo è incompleta.
    const s = config.strumenti.find(x => x.parametri.length > 1)!
    const completa = (n: number): Misura => ({
      id: `c${n}`, pianta_id: idPianta(n), strumento_id: s.id, data_rilievo: OGGI, ora: '09:00',
      valori: Object.fromEntries(s.parametri.map(sp => {
        const p = config.parametri.find(x => x.id === sp.parametro_id)!
        return [p.id, Array.from({ length: p.n_letture }, () => 1)]
      })),
    })
    const prima = completa(2)
    const chiave = Object.keys(prima.valori)[0]
    vi.mocked(misureDelGiorno).mockResolvedValue([completa(1), { ...prima, valori: { [chiave]: prima.valori[chiave] } }])
    apri(s.id)
    expect(await screen.findByText('1 di 56 fatte · 1 incompleta')).toBeInTheDocument()
  })

  it('"Prima da fare: #35" porta a quella pianta', async () => {
    vi.mocked(misureDelGiorno).mockResolvedValue(misure(34))
    const utente = apri()
    await utente.click(await screen.findByRole('button', { name: 'Prima da fare: #35' }))
    expect(posizione()).toBe(`/esperimenti/E/misura/${strumento().id}/${idPianta(35)}`)
  })

  it('un tocco su una cella porta a quella pianta', async () => {
    const utente = apri()
    await utente.click(within(await griglia()).getByRole('button', { name: 'Pianta #12, da fare' }))
    expect(posizione()).toBe(`/esperimenti/E/misura/${strumento().id}/${idPianta(12)}`)
  })

  it('rispetta l\'ordine del giro scelto', async () => {
    useCampoStore.getState().setOrdineGiro('E', { criterio: 'impostazioni', inverso: true })
    apri()
    expect(await screen.findByRole('button', { name: 'Prima da fare: #56' })).toBeInTheDocument()
  })

  it('con il giro finito il pulsante è "Fine giro"', async () => {
    vi.mocked(misureDelGiorno).mockResolvedValue(misure(56))
    const utente = apri()
    await utente.click(await screen.findByRole('button', { name: 'Fine giro' }))
    expect(posizione()).toBe(`/esperimenti/E/misura/${strumento().id}/fine`)
  })

  it('senza le misure del giorno non mostra stati e parte dalla prima', async () => {
    vi.mocked(misureDelGiorno).mockRejectedValue(new TypeError('Failed to fetch'))
    const utente = apri()
    expect(await screen.findByText('Le misure di oggi non sono ancora arrivate.')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Piante del giro' })).not.toBeInTheDocument()
    await utente.click(screen.getByRole('button', { name: 'Parti dalla #1' }))
    expect(posizione()).toBe(`/esperimenti/E/misura/${strumento().id}/${idPianta(1)}`)
  })

  it('con una data di rilievo diversa da oggi mostra il banner', async () => {
    useCampoStore.getState().setData('E', '2026-10-27')
    apri()
    expect(await screen.findByText(/non oggi/)).toBeInTheDocument()
  })

  it('strumento inesistente: lo dice e rimanda alla scelta', async () => {
    apri('non-esiste')
    expect(await screen.findByRole('link', { name: 'Scegli un altro strumento' })).toHaveAttribute('href', '/esperimenti/E/misura')
  })

  it('strumento archiviato: non si misura', async () => {
    strumento().archiviato = true
    apri()
    expect(await screen.findByText(/è archiviato/)).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Piante del giro' })).not.toBeInTheDocument()
  })

  it('un lettore legge la frase di sola lettura e non ha la griglia', async () => {
    vi.mocked(ruoloIn).mockResolvedValue('lettore')
    apri()
    expect(await screen.findByText(SOLO_LETTURA_MISURE)).toBeInTheDocument()
    await act(async () => { await new Promise(r => setTimeout(r, 20)) })
    expect(screen.queryByRole('group', { name: 'Piante del giro' })).not.toBeInTheDocument()
  })

  it('mentre le misure caricano non offre di partire', async () => {
    vi.mocked(misureDelGiorno).mockImplementation(() => new Promise(() => {}))
    apri()
    await screen.findByRole('heading', { level: 1, name: 'SPAD' })
    expect(screen.queryByRole('button', { name: /Parti dalla|Prima da fare|Fine giro/ })).not.toBeInTheDocument()
  })

  it('con un\'altra data non parla di oggi', async () => {
    useCampoStore.getState().setData('E', '2026-10-27')
    vi.mocked(misureDelGiorno).mockRejectedValue(new TypeError('Failed to fetch'))
    apri()
    expect(await screen.findByText('Le misure del 27/10/2026 non sono ancora arrivate.')).toBeInTheDocument()
  })

  it('dopo un errore "Riprova" rilegge le misure', async () => {
    vi.mocked(misureDelGiorno).mockRejectedValue(new TypeError('Failed to fetch'))
    const utente = apri()
    const riprova = await screen.findByRole('button', { name: 'Riprova' })
    vi.mocked(misureDelGiorno).mockResolvedValue([])
    await utente.click(riprova)
    expect(await griglia()).toBeInTheDocument()
  })

  it('un tocco su una pianta dice che si arriva dalla mappa', async () => {
    const utente = apri()
    await utente.click(await screen.findByRole('button', { name: 'Prima da fare: #1' }))
    expect(screen.getByTestId('posizione').dataset.stato).toBe('{"daMappa":true}')
  })

  it('la freccia va dove va il tasto indietro del telefono', async () => {
    const utente = apri(strumento().id, '/esperimenti/E/oggi')
    await griglia()
    await utente.click(screen.getByRole('link', { name: 'Indietro' }))
    expect(posizione()).toBe('/esperimenti/E/oggi')
  })

  it('la freccia porta a /misura', async () => {
    apri()
    await griglia()
    expect(screen.getByRole('link', { name: 'Indietro' })).toHaveAttribute('href', '/esperimenti/E/misura')
  })
})
