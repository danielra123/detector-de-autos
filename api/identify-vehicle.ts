import { identifyVehicleFromImage } from '../server/vehicleVision.js'

type Request = { method?: string; body?: unknown }
type Response = { status(code: number): Response; json(value: unknown): void }

export default async function handler(request: Request, response: Response) {
  if (request.method !== 'POST') return response.status(405).json({ error: 'METHOD_NOT_ALLOWED' })
  const imageData = (request.body as { imageData?: unknown } | undefined)?.imageData
  if (typeof imageData !== 'string' || imageData.length > 1_100_000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(imageData)) {
    return response.status(400).json({ error: 'INVALID_IMAGE' })
  }
  try {
    return response.status(200).json(await identifyVehicleFromImage(imageData))
  } catch (error) {
    console.error('identify-vehicle error:', error)
    const code = error instanceof Error ? error.message : ''
    if (code === 'GEMINI_API_KEY_NOT_CONFIGURED') return response.status(503).json({ error: code })
    return response.status(502).json({ error: 'VEHICLE_IDENTIFICATION_FAILED' })
  }
}
