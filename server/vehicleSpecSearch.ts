const OFFICIAL_DOMAINS: Record<string, string[]> = {
  AUDI: ['audi.com.co'], BMW: ['bmw.com.co'], BYD: ['bydauto.com.co'], CHEVROLET: ['chevrolet.com.co'],
  CHERY: ['chery.com.co'], FORD: ['ford.com.co'], HONDA: ['honda.com.co'], HYUNDAI: ['hyundai.com.co'],
  JAC: ['jac.com.co'], JEEP: ['jeep.com.co'], KIA: ['kia.com.co'], MAZDA: ['mazda.com.co'],
  MERCEDES: ['mercedes-benz.com.co'], NISSAN: ['nissan.com.co'], RENAULT: ['renault.com.co'],
  SUBARU: ['subaru.com.co'], SUZUKI: ['suzukiautos.com.co'], TOYOTA: ['toyota.com.co'], VOLKSWAGEN: ['vw.com.co'],
  VOLVO: ['volvocars.com'],
}
const SECONDARY_DOMAINS = ['km77.com', 'youtube.com', 'youtu.be', 'autocosmos.com.co', 'autocosmos.com', 'auto-data.net']

export type VehicleSpecFacts = { power?: string; torque?: string; acceleration?: string }
export type WebSpecSource = { title: string; url: string; excerpt: string; domain: string; kind: 'fabricante' | 'ficha especializada' | 'video'; facts: VehicleSpecFacts }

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
      query: `${make} ${model} ${year ?? ''} ${displacementCc ? `${displacementCc} cc` : ''} Colombia Latinoamérica ficha técnica potencia torque 0-100 dimensiones transmisión fallas comunes problemas recurrentes averías defectos reportados owners problems reliability review`,
      search_depth: 'basic',
      max_results: 8,
      include_domains: domains,
      include_answer: false,
    }),
  })
  if (!response.ok) throw new Error(`VEHICLE_SOURCE_SEARCH_${response.status}`)
  const payload = await response.json() as { results?: Array<{ title?: string; url?: string; content?: string }> }
  const sources = (payload.results ?? []).flatMap((item) => {
    if (!item.url || !item.title || !item.content) return []
    let domain: string
    try { domain = new URL(item.url).hostname } catch { return [] }
    if (!domains.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`))) return []
    const excerpt = item.content.trim().split(/\s+/).slice(0, 120).join(' ')
    const kind: WebSpecSource['kind'] = domain === 'youtube.com' || domain.endsWith('.youtube.com') || domain === 'youtu.be'
      ? 'video'
      : SECONDARY_DOMAINS.some((allowed) => domain === allowed || domain.endsWith(`.${allowed}`))
        ? 'ficha especializada'
        : 'fabricante'
    return [{ title: item.title, url: item.url, excerpt: excerpt ? `${excerpt}…` : '', domain, kind, facts: extractFacts(item.content) }]
  })
  return { configured: true, sources }
}
