import type { ReactElement } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'

vi.mock('@/lib/supabase', () => ({ supabase: {} }))
vi.mock('@/api/auth', () => ({
  accedi: vi.fn(), registrati: vi.fn(), esci: vi.fn(), useSessione: vi.fn(),
}))
vi.mock('@/api/query', () => ({ useSonoAdmin: vi.fn() }))
vi.mock('sonner', () => ({ toast: Object.assign(vi.fn(), { error: vi.fn() }) }))

import { toast } from 'sonner'
import { esci, useSessione } from '@/api/auth'
import { useSonoAdmin } from '@/api/query'
import { avviaAggiornamento, fermaAggiornamento, type OpzioniRegistrazione } from '@/lib/aggiornamento'
import { accoda, aggiornaVoce, impostaUtenteCoda, vociDi } from '@/lib/coda/codaMisure'
import { AppShell } from './AppShell'

type Utente = ReturnType<typeof userEvent.setup>

const SESSIONE = { user: { email: 'giulia@example.it' } } as Session

function impostaAdmin(admin: boolean) {
  vi.mocked(useSonoAdmin).mockReturnValue({ data: admin } as never)
}

function mostra(shell: ReactElement) {
  render(
    <MemoryRouter initialEntries={['/campo']}>
      <Routes>
        <Route path="/campo" element={shell} />
        <Route path="/" element={<p>Elenco esperimenti</p>} />
        <Route path="/admin/inviti" element={<p>Pagina inviti</p>} />
        <Route path="/catalogo" element={<p>Pagina catalogo</p>} />
      </Routes>
    </MemoryRouter>,
  )
}

const apriMenu = (utente: Utente) => utente.click(screen.getByRole('button', { name: 'Menu' }))

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useSessione).mockReturnValue({ sessione: SESSIONE, caricamento: false })
  impostaAdmin(false)
})

/** Una pagina che mostra una lettura già in cache (non la rilegge): come una pagina con i dati ripristinati. */
function Lettura({ chiave }: { chiave: readonly unknown[] }) {
  useQuery({ queryKey: chiave, queryFn: () => new Promise(() => {}), staleTime: Infinity })
  return null
}

describe('AppShell: senza rete (Piano E, Task E7)', () => {
  afterEach(() => vi.restoreAllMocks())

  function mostraConLetture(letture: [readonly unknown[], number][], nonMostrate: [readonly unknown[], number][] = []) {
    const client = new QueryClient()
    for (const [chiave, letta] of [...letture, ...nonMostrate]) client.setQueryData(chiave, { dati: true }, { updatedAt: letta })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <AppShell titolo="Campo">{letture.map(([chiave]) => <Lettura key={JSON.stringify(chiave)} chiave={chiave} />)}</AppShell>
        </MemoryRouter>
      </QueryClientProvider>,
    )
  }
  const LETTA = new Date(2026, 10, 4, 9, 12).getTime()

  it('dice quando sono stati letti i dati della pagina (la lettura più vecchia)', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    mostraConLetture([[['config', 'E'], LETTA], [['misure', 'giorno', 'E', '2026-11-04'], LETTA + 3_600_000]])
    expect(screen.getByText('Senza rete: dati letti il 04/11 alle 09:12.')).toBeInTheDocument()
  })

  it('conta solo le letture della pagina che sono nella copia sul telefono', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    mostraConLetture(
      [[['config', 'E'], LETTA], [['sonoAdmin'], LETTA - 86_400_000]],
      [[['misure', 'pianta', 'p1'], LETTA - 86_400_000]],
    )
    expect(screen.getByText('Senza rete: dati letti il 04/11 alle 09:12.')).toBeInTheDocument()
  })

  it('con la rete la riga non c\'è; senza rete e senza dati nemmeno', () => {
    mostraConLetture([[['config', 'E'], LETTA]])
    expect(screen.queryByText(/Senza rete/)).not.toBeInTheDocument()
  })

  it('senza rete e senza dati letti la riga non c\'è', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    mostraConLetture([])
    expect(screen.queryByText(/Senza rete/)).not.toBeInTheDocument()
  })
})

describe('AppShell: nuova versione (Piano E, Task E7)', () => {
  let opzioni: OpzioniRegistrazione
  const aggiorna = vi.fn(async () => {})
  beforeEach(() => {
    aggiorna.mockClear()
    avviaAggiornamento(o => { opzioni = o; return aggiorna }, { ricarica: vi.fn() })
  })
  afterEach(() => fermaAggiornamento())

  it('senza una versione nuova il menu non offre di aggiornare', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    await apriMenu(utente)
    expect(screen.queryByRole('button', { name: /Aggiorna/ })).not.toBeInTheDocument()
  })

  it('con una versione nuova pronta, "Nuova versione · Aggiorna" la attiva', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    act(() => opzioni.onNeedRefresh?.())
    await apriMenu(utente)
    await utente.click(screen.getByRole('button', { name: 'Nuova versione · Aggiorna' }))
    expect(aggiorna).toHaveBeenCalledOnce()
  })

  it('con modifiche non salvate prima chiede; "Continua a modificare" lascia tutto com\'è', async () => {
    const avvisa = (e: Event) => e.preventDefault()
    window.addEventListener('beforeunload', avvisa)
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    act(() => opzioni.onNeedRefresh?.())
    await apriMenu(utente)
    await utente.click(screen.getByRole('button', { name: 'Nuova versione · Aggiorna' }))
    const dialogo = await screen.findByRole('dialog', { name: 'Aggiornare con modifiche non salvate?' })
    expect(dialogo).toHaveTextContent('Ci sono modifiche non salvate: aggiornando l\'app andranno perse.')
    expect(aggiorna).not.toHaveBeenCalled()
    await utente.click(screen.getByRole('button', { name: 'Continua a modificare' }))
    expect(aggiorna).not.toHaveBeenCalled()

    await apriMenu(utente)
    await utente.click(screen.getByRole('button', { name: 'Nuova versione · Aggiorna' }))
    await utente.click(await screen.findByRole('button', { name: 'Aggiorna comunque' }))
    expect(aggiorna).toHaveBeenCalledOnce()
    window.removeEventListener('beforeunload', avvisa)
  })
})

describe('AppShell', () => {
  it('mostra il titolo, il contenuto e le azioni della pagina', () => {
    mostra(<AppShell titolo="Campo" azioni={<button>Azione di pagina</button>}><p>Corpo</p></AppShell>)
    expect(screen.getByRole('heading', { level: 1, name: 'Campo' })).toBeInTheDocument()
    expect(screen.getByText('Corpo')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Azione di pagina' })).toBeInTheDocument()
  })

  it('la freccia indietro porta al percorso indicato', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo" indietro="/"><p>Corpo</p></AppShell>)
    await utente.click(screen.getByRole('link', { name: 'Indietro' }))
    expect(await screen.findByText('Elenco esperimenti')).toBeInTheDocument()
  })

  it('un titolo lungo si scrive più piccolo, così le due righe stanno nella testata', () => {
    mostra(<AppShell titolo="Hydrochar × Cuore di Bue"><p>Corpo</p></AppShell>)
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-title', 'leading-tight')
  })

  it('un titolo corto resta grande', () => {
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    // Anche un titolo corto può andare a capo in una testata piena: due righe devono stare nei 56px.
    expect(screen.getByRole('heading', { level: 1 })).toHaveClass('text-headline', 'leading-[1.1]')
  })

  describe('il tasto casa', () => {
    function dentro(percorso: string, onUscita?: (evento: unknown, destinazione: string) => void) {
      render(
        <MemoryRouter initialEntries={[percorso]}>
          <Routes>
            <Route path="/esperimenti/:espId/oggi" element={<AppShell titolo="Oggi" indietro="/esperimenti/E/prima" onUscita={onUscita}><p>Corpo</p></AppShell>} />
            <Route path="/esperimenti/:espId" element={<AppShell titolo="Home"><p>Sono la home</p></AppShell>} />
            <Route path="*" element={<p>Altrove</p>} />
          </Routes>
        </MemoryRouter>,
      )
    }
    const casa = () => screen.queryByRole('link', { name: 'Home dell\'esperimento' })

    it('dentro un esperimento porta alla sua home', async () => {
      const utente = userEvent.setup({ delay: null })
      dentro('/esperimenti/E/oggi')
      expect(casa()).toHaveAttribute('href', '/esperimenti/E')
      await utente.click(casa()!)
      expect(await screen.findByText('Sono la home')).toBeInTheDocument()
    })

    it('sulla home non c\'è', () => {
      dentro('/esperimenti/E')
      expect(casa()).not.toBeInTheDocument()
    })

    it('fuori da un esperimento non c\'è', () => {
      mostra(<AppShell titolo="Campo" indietro="/"><p>Corpo</p></AppShell>)
      expect(casa()).not.toBeInTheDocument()
    })

    it('freccia e casa chiamano onUscita con la loro destinazione, e possono restare', async () => {
      const utente = userEvent.setup({ delay: null })
      const onUscita = vi.fn((evento: unknown) => (evento as Event).preventDefault())
      dentro('/esperimenti/E/oggi', onUscita)
      await utente.click(casa()!)
      await utente.click(screen.getByRole('link', { name: 'Indietro' }))
      expect(onUscita.mock.calls.map(c => (c as unknown[])[1])).toEqual(['/esperimenti/E', '/esperimenti/E/prima'])
      expect(screen.getByText('Corpo')).toBeInTheDocument()
    })
  })

  it('senza `indietro` non c\'è la freccia', () => {
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    expect(screen.queryByRole('link', { name: 'Indietro' })).not.toBeInTheDocument()
  })

  it('il menu è chiuso all\'inizio e mostra l\'email dell\'utente quando si apre', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    expect(screen.queryByText('giulia@example.it')).not.toBeInTheDocument()
    await apriMenu(utente)
    expect(screen.getByText('giulia@example.it')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Esci' })).toBeInTheDocument()
  })

  it('il menu si chiude con Escape', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    await apriMenu(utente)
    await utente.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'Esci' })).not.toBeInTheDocument()
  })

  it('il menu si chiude toccando fuori', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    await apriMenu(utente)
    await utente.click(screen.getByText('Corpo'))
    expect(screen.queryByRole('button', { name: 'Esci' })).not.toBeInTheDocument()
  })

  it('"Catalogo strumenti" è nel menu di tutti e porta a /catalogo', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    expect(screen.queryByRole('link', { name: 'Catalogo strumenti' })).not.toBeInTheDocument()
    await apriMenu(utente)
    await utente.click(screen.getByRole('link', { name: 'Catalogo strumenti' }))
    expect(await screen.findByText('Pagina catalogo')).toBeInTheDocument()
  })

  it('la voce "Inviti" non compare se non si è amministratori', async () => {
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    await apriMenu(utente)
    expect(screen.queryByRole('link', { name: 'Inviti' })).not.toBeInTheDocument()
  })

  it('per l\'amministratore "Inviti" porta a /admin/inviti', async () => {
    impostaAdmin(true)
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
    await apriMenu(utente)
    await utente.click(screen.getByRole('link', { name: 'Inviti' }))
    expect(await screen.findByText('Pagina inviti')).toBeInTheDocument()
  })

  it('"Esci" chiama esci e chiude il menu (il resto lo fanno RequireAuth e la cache centrale)', async () => {
    vi.mocked(esci).mockResolvedValue(undefined)
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)

    await apriMenu(utente)
    await utente.click(screen.getByRole('button', { name: 'Esci' }))

    expect(esci).toHaveBeenCalledOnce()
    expect(screen.queryByRole('button', { name: 'Esci' })).not.toBeInTheDocument()
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('se "esci" fallisce mostra l\'errore tradotto e resta dov\'è', async () => {
    vi.mocked(esci).mockRejectedValue({ message: 'Failed to fetch' })
    const utente = userEvent.setup({ delay: null })
    mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)

    await apriMenu(utente)
    await utente.click(screen.getByRole('button', { name: 'Esci' }))

    await vi.waitFor(() => expect(toast.error).toHaveBeenCalledOnce())
    expect(vi.mocked(toast.error).mock.calls[0][0]).toMatch(/Rete debole/)
    expect(screen.getByText('Corpo')).toBeInTheDocument()
  })

  describe('con misure in coda d\'invio (Piano E, Task E6)', () => {
    const misura = (id: string) => ({ id, pianta_id: 'p', strumento_id: 's', data_rilievo: '2026-10-28', ora: '09:12', valori: {} })
    const metti = (utente: string, id: string) => accoda(utente, 'E', misura(id), { etichetta: '35', strumento: 'SPAD', sulServer: false })
    beforeEach(() => {
      localStorage.clear()
      impostaUtenteCoda('u1')
    })
    afterEach(() => impostaUtenteCoda(null))

    it('l\'intestazione dice quante misure sono da inviare', () => {
      metti('u1', 'm1')
      metti('u1', 'm2')
      metti('u1', 'm3')
      mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
      expect(screen.getByRole('button', { name: '3 misure da inviare' })).toBeInTheDocument()
    })

    it('un altro utente non vede la coda del primo', () => {
      metti('u2', 'm1')
      mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
      expect(screen.queryByRole('button', { name: /da inviare/ })).not.toBeInTheDocument()
    })

    it('"Esci" con misure in coda chiede conferma e dice quando partiranno', async () => {
      vi.mocked(esci).mockResolvedValue(undefined)
      metti('u1', 'm1')
      metti('u1', 'm2')
      metti('u1', 'm3')
      const utente = userEvent.setup({ delay: null })
      mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)

      await apriMenu(utente)
      await utente.click(screen.getByRole('button', { name: 'Esci' }))
      const dialogo = await screen.findByRole('dialog', { name: 'Uscire con misure da inviare?' })
      expect(dialogo).toHaveTextContent('Ci sono 3 misure da inviare: partiranno al tuo prossimo accesso su questo telefono.')
      expect(esci).not.toHaveBeenCalled()

      await utente.click(screen.getByRole('button', { name: 'Resta' }))
      expect(esci).not.toHaveBeenCalled()

      await apriMenu(utente)
      await utente.click(screen.getByRole('button', { name: 'Esci' }))
      await utente.click(await screen.findByRole('button', { name: 'Esci comunque' }))
      expect(esci).toHaveBeenCalledOnce()
    })

    it('le misure rifiutate si dicono a parte: non partono da sole', async () => {
      metti('u1', 'm1')
      metti('u1', 'm2')
      const v = vociDi('u1')[1]
      aggiornaVoce('u1', 'm2', v.revisione, x => ({ ...x, stato: 'rifiutata', errore: 'No.' }))
      const utente = userEvent.setup({ delay: null })
      mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
      await apriMenu(utente)
      await utente.click(screen.getByRole('button', { name: 'Esci' }))
      const dialogo = await screen.findByRole('dialog')
      expect(dialogo).toHaveTextContent('C\'è 1 misura da inviare: partirà al tuo prossimo accesso su questo telefono.')
      expect(dialogo).toHaveTextContent('C\'è 1 misura non inviata: il server l\'ha rifiutata e non partirà da sola.')
    })

    it('solo misure rifiutate: niente "partiranno"', async () => {
      metti('u1', 'm1')
      metti('u1', 'm2')
      for (const v of vociDi('u1')) aggiornaVoce('u1', v.misura.id, v.revisione, x => ({ ...x, stato: 'rifiutata', errore: 'No.' }))
      const utente = userEvent.setup({ delay: null })
      mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
      await apriMenu(utente)
      await utente.click(screen.getByRole('button', { name: 'Esci' }))
      const dialogo = await screen.findByRole('dialog')
      expect(dialogo).toHaveTextContent('Ci sono 2 misure non inviate: il server le ha rifiutate e non partiranno da sole.')
      expect(dialogo).not.toHaveTextContent('da inviare:')
    })

    it('con una misura sola la frase è al singolare', async () => {
      metti('u1', 'm1')
      const utente = userEvent.setup({ delay: null })
      mostra(<AppShell titolo="Campo"><p>Corpo</p></AppShell>)
      await apriMenu(utente)
      await utente.click(screen.getByRole('button', { name: 'Esci' }))
      expect(await screen.findByRole('dialog')).toHaveTextContent('C\'è 1 misura da inviare: partirà al tuo prossimo accesso su questo telefono.')
    })
  })
})
