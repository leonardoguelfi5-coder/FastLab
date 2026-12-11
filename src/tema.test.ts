/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { COLORI_GRAFICO, COLORI_SERIE } from '@/domain/grafico'
import { DURATA_MINIMA_MS } from '@/lib/splash'
import { buttonVariants } from '@/components/ui/button'

const css = readFileSync('src/index.css', 'utf8')
const token = (nome: string) => css.match(new RegExp(`--${nome}:\\s*(#[0-9a-f]{6});`))?.[1] ?? ''

function luminanza(hex: string): number {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function contrasto(a: string, b: string): number {
  const [alto, basso] = [luminanza(a), luminanza(b)].sort((x, y) => y - x)
  return (alto + 0.05) / (basso + 0.05)
}

describe('tema chiaro', () => {
  it('fondo bianco e schema chiaro', () => {
    expect(css).toContain('color-scheme: light')
    expect(token('carta')).toBe('#ffffff')
    expect(token('inchiostro')).toBe('#0f7a5e')
  })

  it.each([
    ['grafite', 'carta'], ['grafite', 'carta-ombra'], ['grafite-tenue', 'carta'], ['grafite-tenue', 'carta-ombra'],
    ['inchiostro', 'carta'], ['inchiostro', 'inchiostro-velato'], ['foglio', 'inchiostro'], ['foglio', 'errore'],
    ['attenzione', 'attenzione-velato'], ['errore', 'errore-velato'], ['foglio', 'attenzione'], ['foglio', 'fascia'],
  ])('il testo %s su %s arriva a 4.5:1', (testo, fondo) => {
    expect(contrasto(token(testo), token(fondo))).toBeGreaterThanOrEqual(4.5)
  })

  it.each(['carta', 'carta-ombra'])('il bordo dei controlli arriva a 3:1 su %s', fondo => {
    expect(contrasto(token('riga-controllo'), token(fondo))).toBeGreaterThanOrEqual(3)
  })

  it('le serie dei grafici arrivano a 3:1 sul fondo del grafico', () => {
    for (const colore of COLORI_SERIE) expect(contrasto(colore, COLORI_GRAFICO.foglio), colore).toBeGreaterThanOrEqual(3)
  })

  it('i colori scritti nel grafico sono quelli dei token', () => {
    expect(COLORI_GRAFICO).toEqual({
      carta: token('carta'), foglio: token('foglio'), grafite: token('grafite'),
      grafiteTenue: token('grafite-tenue'), riga: token('riga'), rigaForte: token('riga-forte'),
    })
  })
})

describe('avvio', () => {
  const html = readFileSync('index.html', 'utf8')
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))

  it('pagina, splash e manifest sono bianchi', () => {
    expect(html).toContain('<meta name="theme-color" content="#ffffff" />')
    expect(html).not.toContain('#0f2523')
    expect([manifest.background_color, manifest.theme_color]).toEqual(['#ffffff', '#ffffff'])
  })

  it('dura un secondo e le animazioni di ingresso ci stanno dentro', () => {
    expect(DURATA_MINIMA_MS).toBe(1000)
    const ingressi = [...html.matchAll(/splash-(?:alone|tendina|arrivo|nome|sale) (\d+)ms var\(--splash-ease\) (\d+)ms/g)]
      .filter(m => Number(m[2]) < 1000) // la barra "sto ancora caricando" parte dopo
    expect(ingressi.length).toBeGreaterThanOrEqual(5)
    for (const m of ingressi) expect(Number(m[1]) + Number(m[2]), m[0]).toBeLessThanOrEqual(1000)
  })
})

describe('ritocchi sul bianco', () => {
  it.each([
    ['toast-salvato', '.toast-salvato [data-icon]'],
    ['toast-attenzione', '[data-type="warning"] [data-icon]'],
    ['toast-errore', '[data-type="error"] [data-icon]'],
  ])('l’icona %s ha il suo colore sul toast scuro', (nome, selettore) => {
    expect(contrasto(token(nome), token('grafite'))).toBeGreaterThanOrEqual(3)
    expect(contrasto(token(nome), token('foglio')), 'non deve sembrare bianca').toBeGreaterThanOrEqual(1.4)
    const regola = css.slice(css.indexOf(`${selettore} {`))
    expect(regola.slice(0, regola.indexOf('}'))).toContain(`color: var(--${nome});`)
  })

  it('il pulsante secondario ha un bordo che si vede, quello disattivato no', () => {
    const classi = buttonVariants({ variant: 'outline' }).split(' ')
    expect(classi).toContain('border-riga-controllo')
    expect(classi).toContain('disabled:border-transparent')
  })
})
