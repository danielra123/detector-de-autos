import type { RefObject } from 'react'
import { ArrowRight, Camera, CameraOff, CarFront, CircleCheck, LoaderCircle, ScanLine, ShieldCheck } from 'lucide-react'
import type { CameraStatus } from '../hooks/useVehicleCamera'
import type { VehicleCategoryDetection } from '../services/vehicleDetection'
import type { VehicleIdentification } from '../services/vehicleIdentification'
import type { VehicleSpecSource } from '../services/vehicleSpecSources'

type Props = {
  videoRef: RefObject<HTMLVideoElement>
  cameraStatus: CameraStatus
  cameraError: Error | null
  detection: VehicleCategoryDetection | null
  identification: VehicleIdentification | null
  identificationStatus: 'idle' | 'analyzing' | 'identified' | 'unknown' | 'error' | 'needs-key'
  cloudEnabled: boolean
  sources: VehicleSpecSource[]
  sourceSearchStatus: 'idle' | 'loading' | 'ready' | 'unconfigured' | 'error'
  detectorLoading: boolean
  copy: {
    title: string; hint: string; start: string; stop: string; switch: string; starting: string; searching: string
    detected: string; analyzing: string; identified: string; modelPending: string; aim: string; aimText: string; category: string
    confidence: string; noModel: string; privacy: string; privacyText: string
    allowCamera: string; noCamera: string; cameraError: string; cloudToggle: string; identifyUnknown: string
    identifyError: string; identifyNeedsKey: string; retryIdentify: string; yearsPending: string; generationPending: string
    visualConfidence: string; searchingSpecs: string; specResultsTitle: string; noSpecSources: string; specKeyMissing: string
    directLookup: string; openDirectLookup: string; manualCatalog: string
  }
  categoryName: string
  onStart: () => void
  onStop: () => void
  onSwitch: () => void
  onOpenCatalog: () => void
  onToggleCloud: () => void
  onDirectLookup: () => void
}

export function VehicleCamera({ videoRef, cameraStatus, cameraError, detection, identification, identificationStatus, cloudEnabled, sources, sourceSearchStatus, detectorLoading, copy, categoryName, onStart, onStop, onSwitch, onOpenCatalog, onToggleCloud, onDirectLookup }: Props) {
  const status = identificationStatus === 'analyzing' ? copy.analyzing : identification ? copy.identified : cameraStatus === 'starting' ? copy.starting
    : cameraStatus === 'error' ? copy.cameraError
      : cameraStatus === 'ready' && detectorLoading ? copy.analyzing
        : detection ? copy.detected
          : cameraStatus === 'ready' ? copy.searching : copy.aim
  const statusClass = identificationStatus === 'analyzing' ? 'starting' : identification ? 'identified' : detection ? 'detected' : cameraStatus

  return (
    <section className="live-scan" aria-label={copy.title}>
      <div className="live-scan-head">
        <div><span className="section-kicker"><ScanLine size={14} /> {copy.title}</span><p>{copy.hint}</p></div>
        <div className={`live-status ${statusClass}`} aria-live="polite"><i />{status}</div>
      </div>

      <div className={`camera-stage ${cameraStatus === 'ready' ? 'is-live' : ''}`}>
        <video ref={videoRef} autoPlay muted playsInline className="camera-video" aria-label={copy.title} />
        {cameraStatus === 'ready' && <div className="scan-frame" aria-hidden="true"><i className="tl"/><i className="tr"/><i className="bl"/><i className="br"/><span /></div>}
        {cameraStatus !== 'ready' && <div className="camera-stage-message">
          {cameraStatus === 'starting' ? <LoaderCircle className="spin" size={30} /> : cameraStatus === 'error' ? <CameraOff size={29} /> : <CarFront size={32} />}
          <strong>{cameraStatus === 'error' ? copy.cameraError : cameraStatus === 'starting' ? copy.starting : copy.aim}</strong>
          <p>{cameraStatus === 'error' ? (cameraError?.name === 'NotAllowedError' ? copy.allowCamera : cameraError?.name === 'NotFoundError' || cameraError?.message === 'CAMERA_UNAVAILABLE' ? copy.noCamera : copy.cameraError) : copy.aimText}</p>
        </div>}
        {cameraStatus === 'ready' && <div className="camera-live-tag"><span /> LIVE</div>}
      </div>

      <div className="camera-toolbar">
        <label className="cloud-consent"><input type="checkbox" checked={cloudEnabled} onChange={onToggleCloud} /><span className="cloud-consent-mark"><ShieldCheck size={15} /></span><span>{copy.cloudToggle}</span></label>
        <div className="camera-actions">
          {cameraStatus === 'ready' ? <>
            <button className="switch-camera" onClick={onSwitch}><Camera size={16} />{copy.switch}</button>
            <button className="start-scan is-stopping" onClick={onStop}><CameraOff size={16} />{copy.stop}</button>
          </> : <button className="start-scan" onClick={onStart} disabled={cameraStatus === 'starting'}>
            {cameraStatus === 'starting' ? <LoaderCircle className="spin" size={16} /> : <Camera size={16} />}{cameraStatus === 'starting' ? copy.starting : copy.start}
          </button>}
        </div>
      </div>

      <div className={`recognition-card ${detection ? 'has-category' : ''}`} aria-live="polite">
        <div className="recognition-icon">{identification || detection ? <CircleCheck size={20} /> : <ScanLine size={19} />}</div>
        <div className="recognition-copy">
          <span className="micro-label">{identification ? copy.identified : detection ? copy.detected : copy.modelPending}</span>
          {identification ? <><strong>{identification.make} {identification.model}</strong><p>{identification.generation || copy.generationPending} · {identification.commercialYearsInColombia?.join(', ') || copy.yearsPending} · {copy.visualConfidence}: {Math.round(identification.confidence * 100)}%</p></>
            : detection ? <><strong>{categoryName}</strong><p>{copy.confidence}: {Math.round(detection.confidence * 100)}% · {copy.noModel}{identificationStatus === 'analyzing' ? ` ${copy.analyzing}…` : ''}{identificationStatus === 'unknown' ? ` ${copy.identifyUnknown}` : ''}{identificationStatus === 'error' ? ` ${copy.identifyError}` : ''}{identificationStatus === 'needs-key' ? ` ${copy.identifyNeedsKey}` : ''}</p></>
              : <><strong>{copy.modelPending}</strong><p>{copy.noModel}</p></>}
        </div>
        <div className="recognition-actions">
          <button className="outline-action" onClick={onDirectLookup} disabled={!detection || identificationStatus === 'analyzing' || identificationStatus === 'needs-key'}>
            {(identificationStatus === 'error' || identificationStatus === 'unknown') && !identification ? copy.retryIdentify : identification ? copy.openDirectLookup : copy.directLookup}<ArrowRight size={15} />
          </button>
          <button className="outline-action manual-catalog-action" onClick={onOpenCatalog}>{copy.manualCatalog}<ArrowRight size={15} /></button>
        </div>
      </div>
      {identification && sourceSearchStatus !== 'idle' && <div className="camera-research-results">
        <div className="research-results-head"><strong>{copy.specResultsTitle}</strong><span>{sourceSearchStatus === 'loading' ? copy.searchingSpecs : ''}</span></div>
        {sourceSearchStatus === 'unconfigured' && <p>{copy.specKeyMissing}</p>}
        {sourceSearchStatus === 'error' && <p>{copy.identifyError}</p>}
        {sourceSearchStatus === 'ready' && sources.length === 0 && <p>{copy.noSpecSources}</p>}
        {sources.slice(0, 2).map((source) => <a className="camera-source-result" key={source.url} href={source.url} target="_blank" rel="noreferrer"><strong>{source.title}</strong><span>{source.excerpt}</span><small>{source.domain} <ArrowRight size={12} /></small></a>)}
      </div>}
      <p className="camera-privacy-note"><ShieldCheck size={13} />{copy.privacyText}</p>
    </section>
  )
}
