import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Link, MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { usePannello } from '@/lib/usePannello'
import { Pannello } from './Pannello'

function Prova() {
  const { aperto, apri, chiudi } = usePannello<'a' | 'b'>()
  return (
    <>
      <button type="button" onClick={() => apri('a')}>Apri A</button>
      <Pannello aperto={aperto === 'a'} titolo="A" onChiudi={chiudi}>
        <button type="button" onClick={() => apri('b')}>Vai a B</button>
        <Link to="/altrove" replace>Altrove</Link>
      </Pannello>
      <Pannello aperto={aperto === 'b'} titolo="B" onChiudi={chiudi}>
        <p>contenuto di B</p>
      </Pannello>
    </>
  )
}

function Strumenti() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  return (
    <>
      <p data-testid="posizione">{pathname}</p>
      <button type="button" data-testid="indietro" onClick={() => navigate(-1)}>indietro</button>
    </>
  )
}

function monta() {
  render(
    <MemoryRouter initialEntries={['/prima', '/home']} initialIndex={1}>
      <Strumenti />
      <Routes>
        <Route path="/home" element={<Prova />} />
        <Route path="*" element={<p>altra pagina</p>} />
      </Routes>
    </MemoryRouter>,
  )
  return userEvent.setup()
}

const posizione = () => screen.getByTestId('posizione').textContent
// Con il pannello aperto il resto della pagina è inerte: il gesto indietro si simula con un evento diretto.
const gestoIndietro = () => screen.getByTestId('indietro').click()
const senzaPannelli = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

describe('Pannello', () => {
  it('si apre con il titolo e porta il focus dentro', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    const pannello = await screen.findByRole('dialog', { name: 'A' })
    await waitFor(() => expect(pannello).toContainElement(document.activeElement as HTMLElement))
  })

  it('"Chiudi" lo chiude e il focus torna sul tasto', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    await utente.click(await screen.findByRole('button', { name: 'Chiudi' }))
    await senzaPannelli()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Apri A' })).toHaveFocus())
    expect(posizione()).toBe('/home')
  })

  it('Esc lo chiude', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    await screen.findByRole('dialog')
    await utente.keyboard('{Escape}')
    await senzaPannelli()
  })

  it('toccando fuori si chiude', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    await screen.findByRole('dialog')
    await utente.click(document.querySelector('[data-slot="dialog-overlay"]')!)
    await senzaPannelli()
  })

  it('il gesto indietro chiude il pannello e resta sulla pagina', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    await screen.findByRole('dialog')
    gestoIndietro()
    await senzaPannelli()
    expect(posizione()).toBe('/home')
  })

  it('passando da un pannello a un altro, un solo indietro torna alla pagina', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    await utente.click(await screen.findByRole('button', { name: 'Vai a B' }))
    await screen.findByRole('dialog', { name: 'B' })
    gestoIndietro()
    await senzaPannelli()
    expect(posizione()).toBe('/home')
  })

  it('da un link del pannello, indietro torna alla pagina senza pannello', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    await utente.click(await screen.findByRole('link', { name: 'Altrove' }))
    await screen.findByText('altra pagina')
    await utente.click(screen.getByTestId('indietro'))
    expect(posizione()).toBe('/home')
    await senzaPannelli()
  })

  it('chiuso due volte di fila non esce dalla pagina', async () => {
    const utente = monta()
    await utente.click(screen.getByRole('button', { name: 'Apri A' }))
    const chiudi = await screen.findByRole('button', { name: 'Chiudi' })
    chiudi.click()
    chiudi.click()
    await senzaPannelli()
    expect(posizione()).toBe('/home')
  })
})

describe('Pannello: forma', () => {
  it('non usa transform per centrarsi su schermi larghi (un visore dentro non resterebbe chiuso nel pannello)', async () => {
    render(
      <MemoryRouter initialEntries={['/p?pannello=1']}>
        <Pannello aperto titolo="Prova" onChiudi={() => {}}><p>dentro</p></Pannello>
      </MemoryRouter>,
    )
    const finestra = (await screen.findByRole('dialog', { name: 'Prova' })) as HTMLElement
    expect(finestra.className).not.toMatch(/translate-x/)
  })
})
