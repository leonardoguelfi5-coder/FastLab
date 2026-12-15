import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { History } from 'lucide-react'
import { Tasto } from './Tasto'

const apri = (avviso?: { quanti: number; testo: string }) =>
  render(<Tasto nome="Ultimi valori" icona={History} avviso={avviso} onClick={() => {}} />)

describe('Tasto', () => {
  it('con un avviso mostra il numero in ambra e lo dice anche a parole', () => {
    apri({ quanti: 2, testo: '2 dati mancanti' })
    const tasto = screen.getByRole('button')
    expect(tasto).toHaveTextContent('2')
    expect(tasto).toHaveAccessibleName(/2 dati mancanti/)
    expect(screen.getByText('2')).toHaveClass('bg-attenzione')
    expect(screen.getByText('2')).toHaveAttribute('aria-hidden', 'true')
  })

  it('con quanti 0, o senza avviso, non mostra niente', () => {
    apri({ quanti: 0, testo: 'nessun dato mancante' })
    expect(screen.getByRole('button')).toHaveTextContent(/^Ultimi valori$/)
  })
})
