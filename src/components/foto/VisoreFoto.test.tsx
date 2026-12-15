import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ConfigEsperimento, Foto } from '@/domain/tipi'
import { VisoreFoto } from './VisoreFoto'

vi.mock('@/lib/usePermessi', () => ({ usePermessi: () => ({ puoCorreggere: () => true, puoMisurare: true, ruolo: 'proprietario' }) }))
vi.mock('@/api/foto', () => ({ aggiornaFoto: vi.fn() }))

const foto = { id: 'f1', data: '2026-10-01', percorso: 'x.jpg', pianta_id: null, creato_da: 'io' } as unknown as Foto
const config = { piante: [], trattamenti: [] } as unknown as ConfigEsperimento

function monta() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <VisoreFoto
        espId="E" config={config} foto={foto} posizione={1} totale={1} url={undefined} urlLetti
        onPrecedente={null} onSuccessiva={null} onChiudi={() => {}} onElimina={() => {}}
      />
    </QueryClientProvider>,
  )
}

describe('VisoreFoto: lo scorrimento della pagina', () => {
  it('chiuso il visore la pagina scorre di nuovo', () => {
    const visore = monta()
    expect(document.body.style.overflow).toBe('hidden')
    visore.unmount()
    expect(document.body.style.overflow).toBe('')
  })

  it('se un pannello aveva già bloccato la pagina e si sblocca prima, il visore non la rimette bloccata', () => {
    document.body.style.overflow = 'hidden'
    const visore = monta()
    // Il pannello si chiude (il gesto indietro) e toglie il suo blocco mentre il visore è ancora a schermo.
    document.body.style.overflow = ''
    visore.unmount()
    expect(document.body.style.overflow).toBe('')
  })
})
