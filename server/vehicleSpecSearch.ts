const OFFICIAL_DOMAINS: Record<string, string[]> = {
  AUDI: ['audi.com.co'], BMW: ['bmw.com.co'], BYD: ['bydauto.com.co'], CHEVROLET: ['chevrolet.com.co'],
  CHERY: ['chery.com.co'], FORD: ['ford.com.co'], HONDA: ['honda.com.co'], HYUNDAI: ['hyundai.com.co'],
  JAC: ['jac.com.co'], JEEP: ['jeep.com.co'], KIA: ['kia.com.co'], MAZDA: ['mazda.com.co'],
  MERCEDES: ['mercedes-benz.com.co'], NISSAN: ['nissan.com.co'], RENAULT: ['renault.com.co'],
  SUBARU: ['subaru.com.co'], SUZUKI: ['suzukiautos.com.co'], TOYOTA: ['toyota.com.co'], VOLKSWAGEN: ['vw.com.co'],
  VOLVO: ['volvocars.com'],
}
const SECONDARY_DOMAINS = [
  'km77.com', 'youtube.com', 'youtu.be', 'autocosmos.com.co', 'autocosmos.com', 'auto-data.net',
  'coches.net', 'motor.es', 'car.info', 'cars-data.com', 'zeperfs.com',
]

export type VehicleSpecFacts = { power?: string; torque?: string; acceleration?: string }
export type WebSpecSource = { title: string; url: string; excerpt: string; domain: string; kind: 'fabricante' | 'ficha especializada' | 'video' | 'otra fuente'; facts: VehicleSpecFacts; evidence: string }

function extractFacts(content: string): VehicleSpecFacts {
  const facts: VehicleSpecFacts = {}
  const powerToken = content.match(/(\d{2,4}(?:[.,]\d+)?)\s*(hp|cv|caballos?(?:\s+de\s+fuerza)?|kW)\b/i)
  if (powerToken && /potencia/i.test(content.slice(Math.max(0, powerToken.index! - 65), powerToken.index! + powerToken[0].length + 30)) && !/kW/i.test(powerToken[2])) {
    facts.power = `${powerToken[1].replace(',', '.')} ${powerToken[2].toLowerCase().startsWith('caballo') ? 'hp' : powerToken[2].toLowerCase()}`
  }
  const torqueToken = content.match(/(\d{2,4}(?:[.,]\d+)?)\s*(Nm|N[·.]?m)\b/i)
  if (torqueToken && /torque/i.test(content.slice(Math.max(0, torqueToken.index! - 45), torqueToken.index! + torqueToken[0].length + 35))) {
    facts.torque = `${torqueToken[1].replace(',', '.')} Nm`
  }
  const accelerationToken = content.match(/(?:0\s*(?:a|[-–])\s*100\s*km\/?h?[^\d]{0,36})(\d{1,2}(?:[.,]\d+)?)\s*(s|segundos?)\b/i)
  if (accelerationToken) facts.acceleration = `${accelerationToken[1].replace(',', '.')} s`
  return facts
}

export async function searchColombianVehicleSpecs(make: string, model: string, year?: number, displacementCc?: number) {
  const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } }
  const apiKey = runtime.process?.env?.TAVILY_API_KEY
  if (!apiKey) return { configured: false, sources: [] as WebSpecSource[] }

  const normalizedMake = make.trim().toLocaleUpperCase('es-CO')
  const brandDomains = OFFICIAL_DOMAINS[normalizedMake] ?? []
  const domains = [...brandDomains, ...SECONDARY_DOMAINS]

  const response = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query: `${make} ${model} ${year ?? ''} ${displacementCc ? `${displacementCc} cc` : ''} ficha técnica especificaciones motor potencia torque transmisión dimensiones seguridad consumo velocidad máxima; technical specifications engine horsepower torque gearbox dimensions safety fuel economy top speed`,
      search_depth: 'basic',
      max_results: 12,
      include_domains: domains,
      include_domains_mode: 'prefer',
      include_raw_content: 'text',
      country: 'colombia',
      include_answer: false,
    }),
  })
  if (!response.ok) throw new Error(`VEHICLE_SOURCE_SEARCH_${response.status}`)
  const payload = await response.json() as { results?: Array<{ title?: string; url?: string; content?: string; raw_content?: string }> }
  const sources = (payload.results ?? []).flatMap((item) => {
    if (!item.url || !item.title || !item.content) return []
    let domain: string
    try { domain = new URL(item.url).hostname } catch { return [] }
    const evidence = (item.raw_content?.trim() || item.content.trim()).split(/\s+/).slice(0, 300).join(' ')
    const excerpt = item.content.trim().split(/\s+/).slice(0, 120).join(' ')
    const isVideo = domain === 'youtube.com' || domain.endsWith('.youtube.com') || domain === 'youtu.be'
    const isOfficial = brandDomains.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`))
    const isSpecialist = SECONDARY_DOMAINS.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`))
    const kind: WebSpecSource['kind'] = isVideo
      ? 'video'
      : isOfficial
        ? 'fabricante'
        : isSpecialist
        ? 'ficha especializada'
        : 'otra fuente'
    return [{ title: item.title, url: item.url, excerpt: excerpt ? `${excerpt}…` : '', domain, kind, facts: extractFacts(evidence), evidence }]
  })
  return { configured: true, sources }
}
