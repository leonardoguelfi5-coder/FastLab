import { useId, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useMisureGiorno, useUltimeMisure } from '@/api/query'
import { BannerData } from '@/components/BannerData'
import { OrdineGiroScelta } from '@/components/giro/OrdineGiroScelta'
import { VoceStrumento } from '@/components/VoceStrumento'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { righeStrumenti, type Giro } from '@/domain/giro'
import type { ConfigEsperimento } from '@/domain/tipi'
import { formattaGiornoMese } from '@/lib/date'
import { percorsoImpostazioni } from '@/lib/percorsi'
import { useAvviaMisura } from '@/lib/useAvviaMisura'
import { useOggi } from '@/lib/useOggi'
import { useCampoStore } from '@/store/campo'

/** Giro cominciato e non finito: lo strumento che si può riprendere. */
const inCorso = (g: Giro | null): g is Giro => g !== null && g.cominciato && g.fatte < g.totale

/**
 * La riga nel font dei dati sotto il nome. Mai un dato falso: finché le letture non arrivano "…", e se la prima fallisce
 * niente (la pagina si usa lo stesso); se fallisce una rilettura restano i dati già letti.
 *  - giro finito: "fatto ✓";
 *  - giro iniziato: "34/56 oggi", o "34/56 il 27/10" se la data di rilievo non è oggi;
 *  - altrimenti la data dell'ultima misura ("ultima volta 21/10"), o "mai misurato".
 * Il progresso viene dalle misure del giorno e vale anche se le ultime date non arrivano; "ultima volta" e "mai
 * misurato" servono entrambe le letture (senza sapere cosa è stato fatto oggi non si può dire "mai").
 */
function testoSecondario(
  giro: Giro | null,
  misureCaricano: boolean,
  ultime: ReturnType<typeof useUltimeMisure>,
  strumentoId: string,
  oggi: string,
  dataRilievo: string,
): string {
  if (misureCaricano) return '…'
  if (!giro) return ''
  if (giro.totale > 0 && giro.fatte === giro.totale) return 'fatto ✓'
  if (giro.cominciato) return `${giro.fatte}/${giro.totale} ${dataRilievo === oggi ? 'oggi' : `il ${formattaGiornoMese(dataRilievo)}`}`
  if (ultime.isPending) return '…'
  // Come per le misure del giorno: una rilettura fallita lascia le date già lette.
  if (ultime.data === undefined) return ''
  const ultima = ultime.data.get(strumentoId)
  return ultima ? `ultima volta ${formattaGiornoMese(ultima)}` : 'mai misurato'
}

function DataRilievo({ espId }: { espId: string }) {
  const id = useId()
  const oggi = useOggi()
  const dataRilievo = useCampoStore(s => s.dati(espId, oggi).dataRilievo)
  const setData = useCampoStore(s => s.setData)

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={id}>Data di rilievo</Label>
      <Input
        id={id}
        type="date"
        variant="campo"
        value={dataRilievo}
        // Svuotare il selettore non è una data: resta quella di prima.
        onChange={e => { if (e.target.value) setData(espId, e.target.value) }}
      />
    </div>
  )
}

/**
 * La scelta dello strumento: data di rilievo, ordine del giro e gli strumenti con a che punto sono. Sta nella pagina
 * "Nuova misura" e nel pannello della home; nel pannello (`sostituisci`) la navigazione sostituisce la sua voce di
 * cronologia, così tornando indietro non si ritrova il pannello aperto.
 */
export function ScegliStrumento({ espId, config, sostituisci }: { espId: string; config: ConfigEsperimento; sostituisci?: boolean }) {
  const oggi = useOggi()
  const { strumentoId, dataRilievo, ordineGiro } = useCampoStore(s => s.dati(espId, oggi))
  const setOrdineGiro = useCampoStore(s => s.setOrdineGiro)
  const { avvia, riprendi } = useAvviaMisura(espId)
  const opzioni = sostituisci ? { replace: true } : undefined
  const misure = useMisureGiorno(espId, dataRilievo)
  const ultime = useUltimeMisure(espId)
  // I dati restano anche se una rilettura in background fallisce: il progresso e "Riprendi" non spariscono per questo.
  // Prima del primo successo non ci sono, e non si calcola nulla.
  const dati = misure.data

  const righe = useMemo(() => righeStrumenti(config, dati, ordineGiro), [config, dati, ordineGiro])
  // Lo strumento dello store sta in cima solo se il suo giro è cominciato e non finito alla data di rilievo.
  const inCima = righe.find(r => r.strumento.id === strumentoId && inCorso(r.giro))
  const ordinate = inCima ? [inCima, ...righe.filter(r => r !== inCima)] : righe

  if (righe.length === 0) {
    return (
      <div className="flex flex-col items-start gap-2">
        <p className="text-grafite-tenue">Questo esperimento non ha strumenti attivi.</p>
        <Link
          to={percorsoImpostazioni(espId, 'strumenti')}
          replace={sostituisci}
          className="inline-flex min-h-11 items-center font-medium text-inchiostro underline decoration-1 underline-offset-4"
        >
          Aggiungine uno dalle Impostazioni
        </Link>
      </div>
    )
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <DataRilievo espId={espId} />
        <BannerData espId={espId} />
        <OrdineGiroScelta ordine={ordineGiro} onCambia={o => setOrdineGiro(espId, o)} />
      </div>
      <ul aria-label="Strumenti" className="-mx-4 flex flex-col">
        {ordinate.map(riga => (
          <li key={riga.strumento.id} className="border-b border-riga first:border-t">
            <VoceStrumento
              strumento={riga.strumento}
              testo={testoSecondario(riga.giro, misure.isPending, ultime, riga.strumento.id, oggi, dataRilievo)}
              onScegli={() => avvia(riga, opzioni)}
            />
            {riga === inCima && riga.prossima && (
              <div className="px-4 pb-3">
                <Button size="lg" className="h-14 w-full" onClick={() => riprendi(riga, opzioni)}>
                  {`Riprendi dalla pianta ${riga.prossima.etichetta}`}
                </Button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
