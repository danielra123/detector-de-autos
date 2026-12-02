import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, CarFront, ChevronDown, Database, ExternalLink, Globe2, Info, LoaderCircle, ScanLine, ShieldCheck, Sparkles, Wrench } from 'lucide-react'
import { VehicleCamera } from './components/VehicleCamera'
import { useVehicleCamera } from './hooks/useVehicleCamera'
import { detectVehicleCategory, loadVehicleDetector, type VehicleCategoryDetection } from './services/vehicleDetection'
import { vehicleIdentificationService, type VehicleIdentification } from './services/vehicleIdentification'
import { captureVehicleCrop } from './services/captureVehicleFrame'
import { findVehicleSpecSources, type VehicleSpecSource, type VehicleSpecSummary } from './services/vehicleSpecSources'
import { getMakes, getModels, getVehicle, getVariants, getYears, type CatalogOption, type VehicleRecord } from './services/vehicleCatalog'

type Language = 'es' | 'en'
type Tab = 'scan' | 'catalog'
const VEHICLE_NAMES: Record<string, string> = { car: 'Automóvil', truck: 'Camioneta', bus: 'Autobús', motorcycle: 'Motocicleta' }
const MANUAL_MODEL_VALUE = '__manual_model__'

const COPY = {
  es: {
    language: 'ES', switchLanguage: 'Cambiar idioma a inglés', brand: 'AUTOSCOPE', strap: 'ESCÁNER AUTOMOTRIZ', navScan: 'Escáner', navCatalog: 'Ficha técnica', eyebrow: 'AUTOSCOPE · VEHICLE SCANNER',
    headline1: 'Cada vehículo', headline2: 'tiene una historia.', intro: 'Encuadra el vehículo. Confirma su versión. Explora su motor, transmisión y datos de fábrica.', local: 'PROCESAMIENTO LOCAL', scanTitle: 'Identificación visual', scanHint: 'Centra un solo vehículo dentro del marco para obtener una lectura más clara.', cameraReady: 'La cámara está lista', cameraStart: 'Iniciar cámara', cameraStop: 'Detener cámara', flip: 'Cambiar cámara',
    loadingCamera: 'Iniciando cámara', loadingModel: 'Analizando imagen', cameraError: 'No pudimos conectar la cámara', permissionError: 'Permite el acceso a la cámara en el navegador y vuelve a intentarlo.', noCamera: 'No encontramos una cámara disponible.', genericError: 'No se pudo iniciar la cámara. Cierra otras aplicaciones que la estén usando e inténtalo otra vez.',
    aimTitle: 'Encuadra un vehículo', aimText: 'La vista en vivo busca categorías generales: automóvil, camioneta, bus o motocicleta.', classDetected: 'VEHÍCULO DETECTADO', classResult: 'Categoría detectada', score: 'Confianza',
    modelLimit: 'El detector actual reconoce categorías generales. La identificación de marca, modelo y generación se conecta después de detectar un vehículo.', goCatalog: 'Ver ficha técnica', privacyTitle: 'Procesamiento local + nube opcional', privacyText: 'Solo se envía un recorte del vehículo cuando activas la identificación en nube o pulsas la búsqueda directa; el video en vivo no se transmite.',
    cameraStarting: 'INICIANDO CÁMARA', cameraSearching: 'BUSCANDO VEHÍCULOS', cameraDetected: 'VEHÍCULO DETECTADO', cameraAnalyzing: 'IDENTIFICANDO MARCA Y MODELO', cameraIdentified: 'IDENTIFICACIÓN PROBABLE', modelPending: 'Identificación pendiente', noMakeModel: 'El detector local solo reconoce la categoría general.', cameraHint: 'El marco guía el encuadre y deja despejada la vista del vehículo.', cameraAllow: 'Permite el acceso a la cámara en el navegador.', cameraUnavailable: 'No encontramos una cámara disponible.', cloudToggle: 'Activar identificación en nube (se enviará un recorte del vehículo)', identifyUnknown: 'No pude determinar marca y modelo con suficiente certeza. Prueba otro ángulo y vuelve a intentar.', identifyError: 'No se pudo consultar el reconocedor. Intenta de nuevo.', identifyNeedsKey: 'Falta configurar GEMINI_API_KEY en .env.local o en Vercel.', retryIdentify: 'Reintentar identificación', directLookup: 'Identificar foto y buscar ficha', openDirectLookup: 'Consultar ficha directamente', manualCatalog: 'Ingresar datos manualmente', yearsPending: 'Años comercializados en Colombia: por confirmar', generationPending: 'Generación por confirmar', confidence: 'Confianza visual', searchingSpecs: 'Buscando fuentes automotrices', specResultsTitle: 'Fuentes técnicas consultadas', noSpecSources: 'No encontramos información de esta referencia en los sitios consultados.', specKeyMissing: 'Configura TAVILY_API_KEY para consultar fichas oficiales.',
    catalogEyebrow: 'REGISTRO FISCAL COLOMBIANO', catalogTitle: 'Consulta una referencia', catalogIntro: 'Marcas, líneas y cilindrajes que aparecen en la tabla colombiana de avalúos. No es una ficha técnica ni un registro completo de ventas.', coverage: 'Fuente: base gravable vehicular 2027 del Ministerio de Transporte. La tabla no confirma en qué años se vendió cada línea ni publica potencia, torque, transmisión, consumo o aceleración.',
    year: 'Año-modelo (tabla fiscal)', make: 'Marca', model: 'Línea', version: 'Cilindraje', choose: 'Seleccionar', loading: 'Cargando…', loadingYears: 'Cargando años…', loadingMakes: 'Buscando marcas…', loadingModels: 'Buscando líneas…', loadingVersions: 'Buscando motores…', loadingSpecs: 'Cargando referencia…', manualModelOption: 'No aparece · ingresar modelo manualmente', manualModelLabel: 'Modelo o versión', manualModelPlaceholder: 'Ej. Corolla Cross XEi Hybrid', displacementOptional: 'Cilindraje en cc (opcional)', manualSearch: 'Consultar ficha técnica', manualReference: 'Modelo ingresado manualmente', manualSourceNote: 'Modelo ingresado manualmente. Las especificaciones encontradas pueden variar según la versión y el mercado.', cameraSourceNote: 'Identificación visual probable. Confirma la versión: las especificaciones pueden variar por año y mercado.', backToCatalog: 'Volver al catálogo',
    emptyCatalog: 'Selecciona año, marca y línea', emptyCatalogText: 'Se mostrarán los datos que contiene la referencia fiscal.', noVersions: 'No hay referencias para esta selección.', apiError: 'No pudimos cargar las referencias. Inténtalo de nuevo.',
    dataSource: 'FUENTE: MINTRANSPORTE COLOMBIA', specs: 'REFERENCIA DE AVALÚO', engine: 'Línea registrada', displacement: 'Cilindraje registrado', cylinders: 'Cilindros', transmission: 'Transmisión', drive: 'Tracción', fuel: 'Combustible', economy: 'Consumo combinado', range: 'Autonomía eléctrica', acceleration: '0–100 km/h', notReported: 'No publicado en esta fuente', notApplicable: 'No aplica',
    performanceNote: 'Esta consulta reproduce datos de una tabla fiscal colombiana; no debe usarse como ficha técnica ni como prueba de que la versión se comercializó en el año elegido. Para una ficha técnica local completa se necesitan datos del fabricante o del importador colombiano.',
    sheetSubtitle: 'Datos reunidos para la referencia seleccionada', sectionEngine: 'Motor', sectionTransmission: 'Transmisión', sectionPerformance: 'Rendimiento', sectionDimensions: 'Dimensiones', sectionSafety: 'Seguridad', engineLine: 'Línea registrada', displacementLabel: 'Cilindraje', power: 'Potencia', torque: 'Torque', topSpeed: 'Velocidad máxima', gearbox: 'Caja', drivetrainLabel: 'Tracción', length: 'Largo', width: 'Ancho', height: 'Alto', wheelbase: 'Distancia entre ejes', airbags: 'Airbags', abs: 'ABS', stability: 'Control de estabilidad', unavailable: 'No encontrado en las fuentes consultadas', searchSources: 'Volver a consultar fuentes', searchingSources: 'Consultando fuentes…', searchNotConfigured: 'La búsqueda web necesita configurar TAVILY_API_KEY en el entorno local o en Vercel.', sourceSearchError: 'No se pudo completar la consulta web. Revisa la conexión e inténtalo de nuevo.', noSources: 'No encontramos resultados en las páginas consultadas para esta marca o referencia.', sourcesTitle: 'Fuentes consultadas', sourcesDisclaimer: 'Las referencias aparecen al final. KM77, videos y otras fichas pueden describir versiones internacionales; algunos datos pueden variar en Colombia.',
    aiSheetLoading: 'Buscando datos y reportes de fallas…', aiNeedsKey: 'La consulta web requiere TAVILY_API_KEY y el análisis con IA requiere GEMINI_API_KEY en .env.local. Reinicia el servidor después de agregarlas.', aiNotConfigured: 'Falta GEMINI_API_KEY. Las fuentes encontradas se muestran abajo, pero no se puede redactar el análisis con IA todavía.', aiNoSources: 'No encontramos páginas con datos para esta referencia en los sitios consultados.', aiError: 'No se pudo preparar la ficha. Revisa las claves de API y vuelve a consultar.', aiNoEvidence: 'Sin datos disponibles en las fuentes consultadas.', commonFaultsTitle: 'Fallas más comunes reportadas', commonFaultsEmpty: 'No aparecieron reportes suficientes en las páginas consultadas.',
    selected: 'REFERENCIA SELECCIONADA', noSpecs: 'Elige una línea para ver la referencia local.', epaLabel: 'Ministerio de Transporte · Colombia', footer: 'HECHO PARA QUIENES AMAN LOS AUTOS',
    detectedVehiclePrompt: 'Busca tu vehículo encontrado',
  },
  en: {
    language: 'EN', switchLanguage: 'Switch language to Spanish', brand: 'AUTOSCOPE', strap: 'AUTOMOTIVE SCANNER', navScan: 'Scanner', navCatalog: 'Technical sheet', eyebrow: 'AUTOSCOPE · VEHICLE SCANNER',
    headline1: 'Every vehicle', headline2: 'has a story.', intro: 'Frame the vehicle. Confirm its version. Explore its engine, transmission, and factory data.', local: 'ON-DEVICE PROCESSING', scanTitle: 'Visual identification', scanHint: 'Center one vehicle inside the frame for a clearer reading.', cameraReady: 'Camera is ready', cameraStart: 'Start camera', cameraStop: 'Stop camera', flip: 'Switch camera',
    loadingCamera: 'Starting camera', loadingModel: 'Analyzing image', cameraError: 'We could not connect the camera', permissionError: 'Allow camera access in your browser and try again.', noCamera: 'No camera was found on this device.', genericError: 'The camera could not start. Close other apps using it and try again.',
    aimTitle: 'Frame a vehicle', aimText: 'Live view looks for broad categories: car, truck, bus, or motorcycle.', classDetected: 'VEHICLE DETECTED', classResult: 'Detected category', score: 'Confidence',
    modelLimit: 'The current detector recognizes broad categories. Make, model, and generation are checked after a vehicle is detected.', goCatalog: 'Open technical sheet', privacyTitle: 'Local processing + optional cloud', privacyText: 'Only a vehicle crop is sent when cloud identification is enabled or you press direct search; the live video stream is never transmitted.',
    cameraStarting: 'STARTING CAMERA', cameraSearching: 'SEARCHING FOR VEHICLES', cameraDetected: 'VEHICLE DETECTED', cameraAnalyzing: 'IDENTIFYING MAKE AND MODEL', cameraIdentified: 'PROBABLE IDENTIFICATION', modelPending: 'Identification pending', noMakeModel: 'The on-device detector only recognizes a broad category.', cameraHint: 'The frame guides composition while keeping the vehicle clear.', cameraAllow: 'Allow camera access in your browser.', cameraUnavailable: 'No camera was found on this device.', cloudToggle: 'Enable cloud identification (a vehicle crop will be sent)', identifyUnknown: 'I could not determine make and model confidently. Try another angle and retry.', identifyError: 'The identification service could not be reached. Try again.', identifyNeedsKey: 'Configure GEMINI_API_KEY in .env.local or Vercel.', retryIdentify: 'Retry identification', directLookup: 'Identify photo and search specs', openDirectLookup: 'Open direct lookup', manualCatalog: 'Enter details manually', yearsPending: 'Years sold in Colombia: to be confirmed', generationPending: 'Generation to be confirmed', confidence: 'Visual confidence', searchingSpecs: 'Searching official sheets', specResultsTitle: 'Technical sources consulted', noSpecSources: 'No information was found for this reference on the sites searched.', specKeyMissing: 'Configure TAVILY_API_KEY to search official sheets.',
    catalogEyebrow: 'COLOMBIAN TAX RECORD', catalogTitle: 'Look up a reference', catalogIntro: 'Makes, lines, and displacements listed in Colombia’s vehicle appraisal table. This is not a technical sheet or a complete sales record.', coverage: 'Source: Colombia Ministry of Transport 2027 taxable-base table. It does not confirm which years each line was sold or list horsepower, torque, transmission, economy, or acceleration.',
    year: 'Model year (tax table)', make: 'Make', model: 'Line', version: 'Displacement', choose: 'Select', loading: 'Loading…', loadingYears: 'Loading years…', loadingMakes: 'Finding makes…', loadingModels: 'Finding lines…', loadingVersions: 'Finding displacements…', loadingSpecs: 'Loading reference…', manualModelOption: 'Not listed · enter a model manually', manualModelLabel: 'Model or trim', manualModelPlaceholder: 'e.g. Corolla Cross XEi Hybrid', displacementOptional: 'Displacement in cc (optional)', manualSearch: 'Search technical sheet', manualReference: 'Model entered manually', manualSourceNote: 'Model entered manually. Specifications found may vary by trim and market.', cameraSourceNote: 'Probable visual identification. Confirm the trim: specifications may vary by year and market.', backToCatalog: 'Back to catalog',
    emptyCatalog: 'Select a year, make, and line', emptyCatalogText: 'The fields available in the tax reference will appear here.', noVersions: 'No references are listed for this selection.', apiError: 'We could not load the references. Try again.',
    dataSource: 'SOURCE: COLOMBIA MINISTRY OF TRANSPORT', specs: 'APPRAISAL REFERENCE', engine: 'Listed line', displacement: 'Listed displacement', cylinders: 'Cylinders', transmission: 'Transmission', drive: 'Drivetrain', fuel: 'Fuel', economy: 'Combined economy', range: 'Electric range', acceleration: '0–100 km/h', notReported: 'Not listed in this source', notApplicable: 'Not applicable',
    performanceNote: 'This lookup reproduces a Colombian tax table; it is not a technical sheet or proof that the version was sold in the selected year. A complete local technical sheet needs data from the manufacturer or Colombian importer.',
    sheetSubtitle: 'Data gathered for the selected reference', sectionEngine: 'Engine', sectionTransmission: 'Transmission', sectionPerformance: 'Performance', sectionDimensions: 'Dimensions', sectionSafety: 'Safety', engineLine: 'Listed line', displacementLabel: 'Displacement', power: 'Power', torque: 'Torque', topSpeed: 'Top speed', gearbox: 'Gearbox', drivetrainLabel: 'Drivetrain', length: 'Length', width: 'Width', height: 'Height', wheelbase: 'Wheelbase', airbags: 'Airbags', abs: 'ABS', stability: 'Stability control', unavailable: 'Not found in the consulted sources', searchSources: 'Search sources again', searchingSources: 'Searching sources…', searchNotConfigured: 'Web search needs TAVILY_API_KEY configured locally or in Vercel.', sourceSearchError: 'Could not complete the web search. Check the connection and try again.', noSources: 'No results found on the pages searched for this make or reference.', sourcesTitle: 'Sources consulted', sourcesDisclaimer: 'References appear at the end. KM77, videos, and other spec sheets may describe international versions; specifications can vary in Colombia.',
    aiSheetLoading: 'Searching for specifications and fault reports…', aiNeedsKey: 'Web search needs TAVILY_API_KEY and AI analysis needs GEMINI_API_KEY in .env.local. Restart the server after adding them.', aiNotConfigured: 'GEMINI_API_KEY is missing. Sources found appear below, but AI analysis cannot be written yet.', aiNoSources: 'No pages with information for this reference were found on the searched sites.', aiError: 'The sheet could not be prepared. Check the API keys and try again.', aiNoEvidence: 'No data available in the consulted sources.', commonFaultsTitle: 'Most common reported faults', commonFaultsEmpty: 'The searched pages did not contain enough fault reports.',
    selected: 'SELECTED REFERENCE', noSpecs: 'Choose a line to view the local reference.', epaLabel: 'Ministry of Transport · Colombia', footer: 'MADE FOR PEOPLE WHO LOVE CARS',
    detectedVehiclePrompt: 'Look up your detected vehicle',
  },
} as const

export default function App() {
  const [language, setLanguage] = useState<Language>(() => localStorage.getItem('vista-language') === 'en' ? 'en' : 'es')
  const [tab, setTab] = useState<Tab>('scan')
  const { videoRef, status: cameraStatus, error: cameraError, start: startCamera, stop: stopCamera } = useVehicleCamera()
  const [vehicleDetection, setVehicleDetection] = useState<VehicleCategoryDetection | null>(null)
  const [detectorLoading, setDetectorLoading] = useState(false)
  const [identifiedVehicle, setIdentifiedVehicle] = useState<VehicleIdentification | null>(null)
  const [identificationStatus, setIdentificationStatus] = useState<'idle' | 'analyzing' | 'identified' | 'unknown' | 'error' | 'needs-key'>('idle')
  const [cloudRecognitionEnabled, setCloudRecognitionEnabled] = useState(false)
  const [specSources, setSpecSources] = useState<VehicleSpecSource[]>([])
  const [specSummary, setSpecSummary] = useState<VehicleSpecSummary | null>(null)
  const [sourceSearchStatus, setSourceSearchStatus] = useState<'idle' | 'loading' | 'ready' | 'unconfigured' | 'error'>('idle')
  const [years, setYears] = useState<CatalogOption[]>([])
  const [makes, setMakes] = useState<CatalogOption[]>([])
  const [models, setModels] = useState<CatalogOption[]>([])
  const [variants, setVariants] = useState<CatalogOption[]>([])
  const [year, setYear] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [manualModelName, setManualModelName] = useState('')
  const [manualDisplacement, setManualDisplacement] = useState('')
  const [variant, setVariant] = useState('')
  const [vehicle, setVehicle] = useState<VehicleRecord | null>(null)
  const [directCameraLookup, setDirectCameraLookup] = useState(false)
  const [catalogBusy, setCatalogBusy] = useState('years')
  const [catalogError, setCatalogError] = useState(false)
  const [detectedBanner, setDetectedBanner] = useState<{ id: number; label: string } | null>(null)
  const t = COPY[language]

  const frameRef = useRef<number | null>(null)
  const busyRef = useRef(false)
  const lastFrameRef = useRef(0)
  const cloudRecognitionRef = useRef(false)
  const detectionStreakRef = useRef(0)
  const noVehicleStreakRef = useRef(0)
  const identificationAttemptedRef = useRef(false)
  const directLookupRequestedRef = useRef(false)

  const toggleCloudRecognition = () => {
    const enabled = !cloudRecognitionRef.current
    cloudRecognitionRef.current = enabled
    setCloudRecognitionEnabled(enabled)
    if (enabled && vehicleDetection) detectionStreakRef.current = Math.max(detectionStreakRef.current, 3)
    if (!enabled && identificationStatus !== 'identified') setIdentificationStatus('idle')
  }

  useEffect(() => {
    if (!detectedBanner) return
    const timer = window.setTimeout(() => setDetectedBanner(null), 3000)
    return () => window.clearTimeout(timer)
  }, [detectedBanner])

  function showDirectLookupForVehicle(identified: VehicleIdentification, searchNow = false) {
    const selected: VehicleRecord = {
      id: -2,
      year: identified.commercialYearsInColombia?.[0] ?? 0,
      make: identified.make,
      model: identified.model,
      generation: identified.generation ?? undefined,
      colombianSource: 'Identificación visual; ficha consultada en fuentes web',
    }
    setVehicle(selected)
    setVariant('camera')
    setDirectCameraLookup(true)
    setDetectedBanner({ id: Date.now(), label: `${identified.make} ${identified.model}` })
    setTab('catalog')
    if (searchNow) {
      const queryModel = [identified.model, identified.generation].filter(Boolean).join(' ')
      void searchSpecSources(selected, queryModel)
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const startDirectLookup = () => {
    if (identifiedVehicle) {
      showDirectLookupForVehicle(identifiedVehicle, true)
      return
    }
    if (!vehicleDetection) return
    directLookupRequestedRef.current = true
    cloudRecognitionRef.current = true
    setCloudRecognitionEnabled(true)
    identificationAttemptedRef.current = false
    detectionStreakRef.current = 2
    setIdentificationStatus('analyzing')
  }

  const openManualCatalog = () => {
    directLookupRequestedRef.current = false
    setDirectCameraLookup(false)
    setVehicle(null)
    setVariant('')
    setSpecSources([])
    setSpecSummary(null)
    setSourceSearchStatus('idle')
    setTab('catalog')
    if (vehicleDetection && !identifiedVehicle) {
      setDetectedBanner({ id: Date.now(), label: VEHICLE_NAMES[vehicleDetection.category] ?? vehicleDetection.category })
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  useEffect(() => {
    let cancelled = false
    const scanFrame = async () => {
      if (cancelled) return
      const video = videoRef.current
      if (!video || video.readyState < 2) { frameRef.current = requestAnimationFrame(scanFrame); return }
      const now = performance.now()
      if (busyRef.current || now - lastFrameRef.current < 900) { frameRef.current = requestAnimationFrame(scanFrame); return }
      lastFrameRef.current = now
      busyRef.current = true
      try {
        const detection = await detectVehicleCategory(video)
        if (cancelled) return
        setVehicleDetection((current) => {
          if (!detection) return current ? null : current
          if (current && current.category === detection.category && Math.abs(current.confidence - detection.confidence) < 0.06) return current
          return detection
        })
        if (!detection) {
          detectionStreakRef.current = 0
          noVehicleStreakRef.current += 1
          if (noVehicleStreakRef.current >= 3) {
            directLookupRequestedRef.current = false
            identificationAttemptedRef.current = false
            setIdentifiedVehicle(null)
            setIdentificationStatus('idle')
            setSpecSources([])
            setSpecSummary(null)
            setSourceSearchStatus('idle')
          }
        } else {
          noVehicleStreakRef.current = 0
          detectionStreakRef.current += 1
          if (cloudRecognitionRef.current && !identificationAttemptedRef.current && detectionStreakRef.current >= 3) {
            identificationAttemptedRef.current = true
            const imageData = captureVehicleCrop(video, detection.bbox)
            setIdentificationStatus('analyzing')
            void (async () => {
              try {
                const result = await vehicleIdentificationService.identify(imageData)
                if (cancelled) return
                if (!result) {
                  directLookupRequestedRef.current = false
                  setIdentifiedVehicle(null)
                  setIdentificationStatus('unknown')
                  setSpecSources([])
                  setSpecSummary(null)
                  setSourceSearchStatus('idle')
                  return
                }
                setIdentifiedVehicle(result)
                setIdentificationStatus('identified')
                setSpecSources([])
                setSpecSummary(null)
                setSourceSearchStatus('idle')
                if (directLookupRequestedRef.current) {
                  directLookupRequestedRef.current = false
                  showDirectLookupForVehicle(result, true)
                }
              } catch (error) {
                if (cancelled) return
                directLookupRequestedRef.current = false
                const code = error instanceof Error ? error.message : ''
                setIdentificationStatus(code === 'GEMINI_API_KEY_NOT_CONFIGURED' ? 'needs-key' : 'error')
              }
            })()
          }
        }
      } catch (error) {
        console.warn('No se pudo analizar este fotograma.', error)
      } finally {
        busyRef.current = false
      }
      if (!cancelled) frameRef.current = requestAnimationFrame(scanFrame)
    }

    setVehicleDetection(null)
    setIdentifiedVehicle(null)
    setIdentificationStatus('idle')
    detectionStreakRef.current = 0
    noVehicleStreakRef.current = 0
    identificationAttemptedRef.current = false
    if (cameraStatus === 'ready') {
      setDetectorLoading(true)
      void loadVehicleDetector().then(() => {
        if (!cancelled) {
          setDetectorLoading(false)
          frameRef.current = requestAnimationFrame(scanFrame)
        }
      }).catch((error) => {
        console.warn('No se pudo cargar el detector de categorías.', error)
        if (!cancelled) setDetectorLoading(false)
      })
    } else {
      setDetectorLoading(false)
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
    return () => {
      cancelled = true
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    }
  }, [cameraStatus, videoRef])

  useEffect(() => {
    let cancelled = false
    const initialize = async () => {
      setCatalogBusy('years')
      try {
        const availableYears = await getYears()
        if (cancelled) return
        const sorted = availableYears.sort((a, b) => Number(b.value) - Number(a.value))
        setYears(sorted)
        const preferredYear = sorted.find((option) => option.value === String(new Date().getFullYear()))?.value ?? sorted[0]?.value ?? ''
        if (!preferredYear) throw new Error('NO_YEARS')
        setYear(preferredYear)
        setCatalogBusy('makes')
        const availableMakes = await getMakes(preferredYear)
        if (!cancelled) setMakes(availableMakes.sort((a, b) => a.text.localeCompare(b.text)))
        if (!cancelled) setCatalogBusy('')
      } catch {
        if (!cancelled) { setCatalogError(true); setCatalogBusy('') }
      }
    }
    void initialize()
    return () => { cancelled = true }
  }, [])

  const selectYear = async (value: string) => {
    setYear(value); setMake(''); setModel(''); setVariant(''); setMakes([]); setModels([]); setVariants([]); setVehicle(null); setCatalogError(false); setCatalogBusy('makes')
    setManualModelName(''); setManualDisplacement('')
    setSpecSources([]); setSpecSummary(null); setSourceSearchStatus('idle')
    try { setMakes((await getMakes(value)).sort((a, b) => a.text.localeCompare(b.text))); setCatalogBusy('') }
    catch { setCatalogError(true); setCatalogBusy('') }
  }

  const selectMake = async (value: string) => {
    setMake(value); setModel(''); setVariant(''); setModels([]); setVariants([]); setVehicle(null); setCatalogError(false)
    setManualModelName(''); setManualDisplacement('')
    setSpecSources([]); setSpecSummary(null); setSourceSearchStatus('idle')
    if (!value) return
    setCatalogBusy('models')
    try { setModels((await getModels(year, value)).sort((a, b) => a.text.localeCompare(b.text))); setCatalogBusy('') }
    catch { setCatalogError(true); setCatalogBusy('') }
  }

  const selectModel = async (value: string) => {
    setModel(value); setVariant(''); setVariants([]); setVehicle(null); setCatalogError(false)
    setManualModelName(''); setManualDisplacement('')
    setSpecSources([]); setSpecSummary(null); setSourceSearchStatus('idle')
    if (!value) return
    if (value === MANUAL_MODEL_VALUE) return
    setCatalogBusy('variants')
    try { setVariants(await getVariants(year, make, value)); setCatalogBusy('') }
    catch { setCatalogError(true); setCatalogBusy('') }
  }

  async function searchSpecSources(selected: VehicleRecord, modelQuery = selected.model) {
    setSourceSearchStatus('loading')
    setSpecSources([])
    setSpecSummary(null)
    try {
      const result = await findVehicleSpecSources(selected.make, modelQuery, selected.year || undefined, selected.displ ? Math.round(selected.displ * 1000) : undefined)
      setSpecSources(result.sources)
      setSpecSummary(result.summary)
      setSourceSearchStatus(!result.configured ? 'unconfigured' : 'ready')
    } catch {
      setSourceSearchStatus('error')
    }
  }

  function returnToCatalogBrowser() {
    if (directCameraLookup) {
      setDirectCameraLookup(false)
      setVehicle(null)
      setVariant('')
      setSpecSources([])
      setSpecSummary(null)
      setSourceSearchStatus('idle')
    }
    setTab('catalog')
  }

  const selectVariant = async (id: string) => {
    setVariant(id); setVehicle(null); setCatalogError(false)
    setSpecSources([]); setSpecSummary(null); setSourceSearchStatus('idle')
    if (!id) return
    setCatalogBusy('vehicle')
    try {
      const selected = await getVehicle(id)
      setVehicle(selected); setCatalogBusy('')
      void searchSpecSources(selected)
    }
    catch { setCatalogError(true); setCatalogBusy('') }
  }

  const searchManualModel = () => {
    const name = manualModelName.trim()
    const displacementCc = manualDisplacement.trim() ? Number(manualDisplacement) : undefined
    if (!year || !make || !name || (displacementCc !== undefined && (!Number.isInteger(displacementCc) || displacementCc < 1 || displacementCc > 15000))) return
    const selected: VehicleRecord = {
      id: -1,
      year: Number(year),
      make,
      model: name,
      displ: displacementCc ? displacementCc / 1000 : undefined,
      eng_dscr: name,
      colombianSource: 'Referencia ingresada manualmente',
    }
    setVariant(MANUAL_MODEL_VALUE)
    setVehicle(selected)
    setCatalogError(false)
    void searchSpecSources(selected)
  }

  const manualDisplacementIsValid = !manualDisplacement.trim() || (Number.isInteger(Number(manualDisplacement)) && Number(manualDisplacement) >= 1 && Number(manualDisplacement) <= 15000)

  const toggleLanguage = () => {
    const next = language === 'es' ? 'en' : 'es'
    setLanguage(next)
    localStorage.setItem('vista-language', next)
  }

  const formatEngine = () => {
    if (!vehicle) return t.notReported
    return vehicle.eng_dscr || t.notReported
  }

  const formatDisplacement = () => vehicle?.displ
    ? `${Math.round(vehicle.displ * 1000).toLocaleString(language === 'es' ? 'es-CO' : 'en-US')} cc`
    : t.notReported

  const sourcedFact = (key: keyof NonNullable<typeof specSummary>['facts']) => {
    const researched = specSummary?.facts[key]
    if (researched?.value && researched.sourceUrl) return <span className="sourced-spec">{researched.value}</span>
    if (key === 'power' || key === 'torque' || key === 'acceleration') {
      const source = specSources.find((item) => item.facts[key])
      if (source) return <span className="sourced-spec">{source.facts[key]}</span>
    }
    return null
  }

  const factRows = (items: Array<[string, keyof NonNullable<typeof specSummary>['facts']]>) => {
    const rows = items.map(([label, key]) => ({ label, value: sourcedFact(key) })).filter((row) => row.value)
    return rows.length
      ? <dl>{rows.map((row) => <div key={row.label}><dt>{row.label}</dt><dd>{row.value}</dd></div>)}</dl>
      : <p className="section-empty">{t.aiNoEvidence}</p>
  }

  return (
    <main className="auto-shell">
      <header className="auto-topbar">
        <a className="auto-brand" href="#inicio" aria-label={t.brand}><span className="brand-emblem"><CarFront size={21} /></span><span>{t.brand}<small>{t.strap}</small></span></a>
        <nav className="auto-nav" aria-label={language === 'es' ? 'Navegación principal' : 'Main navigation'}>
          <button className={tab === 'scan' ? 'active' : ''} onClick={() => setTab('scan')}><ScanLine size={15} />{t.navScan}</button>
          <button className={tab === 'catalog' ? 'active' : ''} onClick={returnToCatalogBrowser}><Database size={15} />{t.navCatalog}</button>
        </nav>
        <div className="topbar-actions"><span className="connection-indicator"><span /> {t.local}</span><button className="language-button" onClick={toggleLanguage} aria-label={t.switchLanguage}><Globe2 size={15} /><span>{t.language}</span></button></div>
      </header>

      {detectedBanner && (
        <div className="detected-vehicle-toast" role="status" aria-live="polite" key={detectedBanner.id}>
          <CarFront size={18} />
          <div>
            <span>{t.detectedVehiclePrompt}</span>
            <strong>{detectedBanner.label}</strong>
          </div>
        </div>
      )}

      {tab === 'scan' ? <>
        <section className="camera-page-title" id="inicio"><div><span className="auto-eyebrow"><Sparkles size={13} /> {t.eyebrow}</span><h1>{t.headline1} <span>{t.headline2}</span></h1></div><span className="camera-promise">{t.cameraHint}</span></section>
        <VehicleCamera
          videoRef={videoRef}
          cameraStatus={cameraStatus}
          cameraError={cameraError}
          detection={vehicleDetection}
          detectorLoading={detectorLoading}
          categoryName={vehicleDetection ? VEHICLE_NAMES[vehicleDetection.category] ?? vehicleDetection.category : ''}
          identification={identifiedVehicle}
          identificationStatus={identificationStatus}
          cloudEnabled={cloudRecognitionEnabled}
          sources={specSources}
          sourceSearchStatus={sourceSearchStatus}
          copy={{ title: t.scanTitle, hint: t.cameraHint, start: t.cameraStart, stop: t.cameraStop, switch: t.flip, starting: t.cameraStarting, searching: t.cameraSearching, detected: t.cameraDetected, analyzing: t.cameraAnalyzing, identified: t.cameraIdentified, modelPending: t.modelPending, aim: t.aimTitle, aimText: t.aimText, category: t.classResult, confidence: t.score, noModel: t.noMakeModel, privacy: t.privacyTitle, privacyText: t.privacyText, allowCamera: t.cameraAllow, noCamera: t.cameraUnavailable, cameraError: t.cameraError, cloudToggle: t.cloudToggle, identifyUnknown: t.identifyUnknown, identifyError: t.identifyError, identifyNeedsKey: t.identifyNeedsKey, retryIdentify: t.retryIdentify, yearsPending: t.yearsPending, generationPending: t.generationPending, visualConfidence: t.confidence, searchingSpecs: t.searchingSpecs, specResultsTitle: t.specResultsTitle, noSpecSources: t.noSpecSources, specKeyMissing: t.specKeyMissing, directLookup: t.directLookup, openDirectLookup: t.openDirectLookup, manualCatalog: t.manualCatalog }}
          onStart={() => void startCamera()}
          onStop={stopCamera}
          onSwitch={() => void startCamera(true)}
          onOpenCatalog={openManualCatalog}
          onToggleCloud={toggleCloudRecognition}
          onDirectLookup={startDirectLookup}
        />
      </> : <section className={`catalog-layout${directCameraLookup ? ' direct-lookup' : ''}`}>
        {!directCameraLookup && <div className="catalog-sidebar">
          <div className="catalog-title"><div className="aside-icon"><Database size={18} /></div><span className="micro-label">{t.catalogEyebrow}</span></div>
          <h2>{t.catalogTitle}</h2><p className="catalog-intro">{t.catalogIntro}</p>
          <div className="catalog-field"><label htmlFor="year-select">{t.year}</label><div className="select-box"><select id="year-select" value={year} onChange={(event) => void selectYear(event.target.value)} disabled={!years.length || catalogBusy === 'years'}><option value="">{catalogBusy === 'years' ? t.loading : t.choose}</option>{years.map((item) => <option key={item.value} value={item.value}>{item.text}</option>)}</select><ChevronDown size={15} /></div></div>
          <div className="catalog-field"><label htmlFor="make-select">{t.make}</label><div className="select-box"><select id="make-select" value={make} onChange={(event) => void selectMake(event.target.value)} disabled={!year || catalogBusy === 'makes'}><option value="">{catalogBusy === 'makes' ? t.loading : t.choose}</option>{makes.map((item) => <option key={item.value} value={item.text}>{item.text}</option>)}</select><ChevronDown size={15} /></div></div>
          <div className="catalog-field"><label htmlFor="model-select">{t.model}</label><div className="select-box"><select id="model-select" value={model} onChange={(event) => void selectModel(event.target.value)} disabled={!make || catalogBusy === 'models'}><option value="">{catalogBusy === 'models' ? t.loading : t.choose}</option>{models.map((item) => <option key={item.value} value={item.text}>{item.text}</option>)}<option value={MANUAL_MODEL_VALUE}>{t.manualModelOption}</option></select><ChevronDown size={15} /></div></div>
          {model === MANUAL_MODEL_VALUE ? <div className="manual-model-entry">
            <div className="catalog-field"><label htmlFor="manual-model-name">{t.manualModelLabel}</label><input id="manual-model-name" type="text" value={manualModelName} maxLength={120} placeholder={t.manualModelPlaceholder} onChange={(event) => { setManualModelName(event.target.value); if (vehicle?.id === -1) { setVehicle(null); setSpecSources([]); setSpecSummary(null); setSourceSearchStatus('idle') } }} /></div>
            <div className="catalog-field"><label htmlFor="manual-model-displacement">{t.displacementOptional}</label><input id="manual-model-displacement" type="number" min="1" max="15000" step="1" value={manualDisplacement} placeholder="1197" onChange={(event) => { setManualDisplacement(event.target.value); if (vehicle?.id === -1) { setVehicle(null); setSpecSources([]); setSpecSummary(null); setSourceSearchStatus('idle') } }} /></div>
            <button className="source-search-button manual-model-submit" onClick={searchManualModel} disabled={!manualModelName.trim() || !manualDisplacementIsValid || sourceSearchStatus === 'loading'}>{sourceSearchStatus === 'loading' ? <LoaderCircle className="spin" size={16} /> : <ScanLine size={16} />}{sourceSearchStatus === 'loading' ? t.searchingSources : t.manualSearch}</button>
          </div> : <div className="catalog-field"><label htmlFor="variant-select">{t.version}</label><div className="select-box"><select id="variant-select" value={variant} onChange={(event) => void selectVariant(event.target.value)} disabled={!model || catalogBusy === 'variants'}><option value="">{catalogBusy === 'variants' ? t.loading : t.choose}</option>{variants.map((item) => <option key={item.value} value={item.value}>{item.text}</option>)}</select><ChevronDown size={15} /></div></div>}
          {catalogBusy && catalogBusy !== 'vehicle' && <div className="catalog-loading"><LoaderCircle className="spin" size={15} />{catalogBusy === 'years' ? t.loadingYears : catalogBusy === 'makes' ? t.loadingMakes : catalogBusy === 'models' ? t.loadingModels : t.loadingVersions}</div>}
          {catalogError && <p className="catalog-error">{t.apiError}</p>}
          <div className="catalog-coverage"><Info size={15} /><span>{t.coverage}</span></div>
          <a className="source-link" href="https://mintransporte.gov.co/publicaciones/" target="_blank" rel="noreferrer">{t.epaLabel}<ExternalLink size={13} /></a>
        </div>}

        <div className="spec-panel">
          {vehicle ? <>
            <div className="spec-hero"><div><span className="section-kicker">{t.selected}</span><h2>{vehicle.make} <span>{vehicle.model}</span></h2><p>{vehicle.year ? `${t.year}: ${vehicle.year}` : t.yearsPending} · {vehicle.id === -2 ? vehicle.generation || t.generationPending : variants.find((item) => item.value === variant)?.text ?? (vehicle.id === -1 ? t.manualReference : '')}</p></div><div className="spec-car-icon"><CarFront size={43} /></div></div>
            <div className="technical-sheet-head"><div><h3>{t.navCatalog}</h3><p>{t.sheetSubtitle}</p></div><div className="technical-sheet-actions">{directCameraLookup && <button className="catalog-back-button" onClick={returnToCatalogBrowser}><ArrowLeft size={15} />{t.backToCatalog}</button>}<button className="source-search-button" onClick={() => void searchSpecSources(vehicle, vehicle.generation ? `${vehicle.model} ${vehicle.generation}` : vehicle.model)} disabled={sourceSearchStatus === 'loading'}>{sourceSearchStatus === 'loading' ? <LoaderCircle className="spin" size={16} /> : <ScanLine size={16} />}{sourceSearchStatus === 'loading' ? t.searchingSources : t.searchSources}</button></div></div>
            {sourceSearchStatus === 'loading' && <div className="ai-sheet-status"><LoaderCircle size={16} className="spin" />{t.aiSheetLoading}</div>}
            {sourceSearchStatus === 'unconfigured' && <p className="source-search-message">{t.aiNeedsKey}</p>}
            {sourceSearchStatus === 'error' && <p className="source-search-message is-error">{t.aiError}</p>}
            {sourceSearchStatus === 'ready' && !specSources.length && <p className="source-search-message">{t.aiNoSources}</p>}
            {sourceSearchStatus === 'ready' && specSources.length > 0 && !specSummary && <p className="source-search-message">{t.aiNotConfigured}</p>}
            {specSummary?.commonFaults && <div className="common-faults-section"><div className="ai-summary-heading"><Wrench size={15} /><h4>{t.commonFaultsTitle}</h4></div><p>{specSummary.commonFaults}</p></div>}
            <div className="technical-sections">
              <section className="technical-section"><h4>{t.sectionEngine}</h4><dl><div><dt>{t.engineLine}</dt><dd>{formatEngine()}</dd></div><div><dt>{t.displacementLabel}</dt><dd>{formatDisplacement()}</dd></div></dl>{factRows([[t.power, 'power'], [t.torque, 'torque']])}</section>
              <section className="technical-section"><h4>{t.sectionTransmission}</h4>{factRows([[t.gearbox, 'gearbox'], [t.drivetrainLabel, 'drivetrain']])}</section>
              <section className="technical-section"><h4>{t.sectionPerformance}</h4>{factRows([[t.acceleration, 'acceleration'], [t.topSpeed, 'topSpeed']])}</section>
              <section className="technical-section"><h4>{t.sectionDimensions}</h4>{factRows([[t.length, 'length'], [t.width, 'width'], [t.height, 'height'], [t.wheelbase, 'wheelbase']])}</section>
              <section className="technical-section"><h4>{t.sectionSafety}</h4>{factRows([[t.airbags, 'airbags'], [t.abs, 'abs'], [t.stability, 'stability']])}</section>
            </div>
            <div className="spec-source"><ShieldCheck size={14} />{vehicle.id === -2 ? t.cameraSourceNote : vehicle.id === -1 ? t.manualSourceNote : t.performanceNote}</div>
            {vehicle.id > 0 && <div className="spec-source"><Database size={14} />{t.dataSource}<span>·</span>{t.epaLabel}</div>}
            {sourceSearchStatus === 'ready' && specSources.length > 0 && <div className="web-sources"><div className="web-sources-head"><h4>{t.sourcesTitle}</h4><p>{t.sourcesDisclaimer}</p></div>{specSources.map((source) => <article className="web-source" key={source.url}><div><strong>{source.title}</strong><span>{source.kind} · {source.domain}</span></div><p>{source.excerpt}</p><a href={source.url} target="_blank" rel="noreferrer">{t.dataSource}<ExternalLink size={13} /></a></article>)}</div>}
          </> : <div className="spec-empty"><div className="empty-car-mark"><CarFront size={40} /></div><span className="section-kicker">{t.dataSource}</span><h2>{catalogBusy === 'vehicle' ? t.loadingSpecs : t.emptyCatalog}</h2><p>{catalogBusy === 'vehicle' ? <LoaderCircle className="spin" size={16} /> : t.emptyCatalogText}</p><div className="empty-spec-lines"><span /><span /><span /><span /></div></div>}
        </div>
      </section>}

      <footer className="auto-footer"><span>{t.footer}</span><span>CATÁLOGO COLOMBIANO <span className="footer-separator">·</span> MINTRANSPORTE</span></footer>
    </main>
  )
}
