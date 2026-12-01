import { researchColombianVehicleSpecs } from '../server/vehicleSpecResearch.js'

type Request = { method?: string; query: Record<string, string | string[] | undefined> }
type Response = { status(code: number): Response; json(value: unknown): void }

export default async function handler(request: Request, response: Response) {
  if (request.method !== 'GET') return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' })
  const make = typeof request.query.make === 'string' ? request.query.make : ''
  const model = typeof request.query.model === 'string' ? request.query.model : ''
  const yearValue = typeof request.query.year === 'string' ? Number(request.query.year) : undefined
  const displacementValue = typeof request.query.displacementCc === 'string' ? Number(request.query.displacementCc) : undefined
  if (!make || !model || (yearValue !== undefined && !Number.isInteger(yearValue)) || make.length > 80 || model.length > 120 || (displacementValue !== undefined && (!Number.isInteger(displacementValue) || displacementValue < 1 || displacementValue > 15000))) {
    return response.status(400).json({ error: 'INVALID_VEHICLE_REFERENCE' })
  }
  try {
    return response.status(200).json(await researchColombianVehicleSpecs(make, model, yearValue, displacementValue))
  } catch (error) {
    console.error('vehicle-specs error:', error)
    return response.status(502).json({ error: 'SOURCE_SEARCH_FAILED' })
  }
}
