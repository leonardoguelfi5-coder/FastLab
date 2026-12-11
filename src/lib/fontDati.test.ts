/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const paginaHtml = readFileSync('index.html', 'utf8')
const pacchetto = readFileSync('package.json', 'utf8')
// I fogli di stile si leggono dal disco: nei test gli import .css arrivano vuoti.
const stile = readFileSync('src/index.css', 'utf8')

// Un solo carattere in tutta l'app: Figtree (restyling 2026-12). Dei vecchi non deve restare nulla.
const sorgenti = import.meta.glob(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const VECCHI = /Atkinson|Space Grotesk|atkinson-hyperlegible|space-grotesk|fontsource-variable\/geist/

describe('font', () => {
  it('nessun file dell\'app nomina più i vecchi caratteri', () => {
    const tutti = { ...sorgenti, '/index.html': paginaHtml, '/package.json': pacchetto, '/src/index.css': stile }
    expect(Object.keys(tutti).length).toBeGreaterThan(50)
    expect(Object.entries(tutti).filter(([, testo]) => VECCHI.test(testo)).map(([file]) => file)).toEqual([])
  })

  it('main.tsx importa Figtree', () => {
    expect(sorgenti['/src/main.tsx']).toContain('@fontsource-variable/figtree/index.css')
  })

  it('testo, numeri e titoli usano Figtree', () => {
    for (const nome of ['--font-sans', '--font-mono', '--font-heading', '--font-display']) {
      const riga = stile.split('\n').find(r => r.trim().startsWith(`${nome}:`))
      expect(riga, nome).toContain('"Figtree Variable"')
    }
  })
})
