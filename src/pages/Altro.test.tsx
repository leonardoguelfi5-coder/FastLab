import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

// Della cornice qui non si prova nulla: conta solo l'elenco delle voci.
vi.mock('@/components/AppShell', () => ({ AppShell: ({ children }: { children: React.ReactNode }) => <>{children}</> }))

import { Altro } from './Altro'

describe('Altro', () => {
  it('ha solo Impostazioni e Catalogo strumenti', () => {
    render(
      <MemoryRouter initialEntries={['/esperimenti/E/altro']}>
        <Routes><Route path="/esperimenti/:espId/altro" element={<Altro />} /></Routes>
      </MemoryRouter>,
    )
    expect(screen.getAllByRole('link')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'Impostazioni' })).toHaveAttribute('href', '/esperimenti/E/impostazioni')
    expect(screen.getByRole('link', { name: 'Catalogo strumenti' })).toHaveAttribute('href', '/catalogo')
    expect(screen.queryByRole('link', { name: 'Oggi' })).not.toBeInTheDocument()
  })
})
