/** Contract for the future Colombia-specific make/model recognition model. */
export type VehicleIdentification = {
  make: string
  model: string
  generation: string | null
  commercialYearsInColombia: number[] | null
  confidence: number
}

export interface VehicleIdentificationService {
  identify(imageData: string): Promise<VehicleIdentification | null>
}

/** Sends one confirmed vehicle crop to the server-side vision provider. */
export const vehicleIdentificationService: VehicleIdentificationService = {
  async identify(imageData) {
    const response = await fetch('/api/identify-vehicle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageData }),
    })
    if (!response.ok) {
      const error = await response.json().catch(() => ({})) as { error?: string }
      throw new Error(error.error ?? 'VEHICLE_IDENTIFICATION_FAILED')
    }
    const result = await response.json() as { identified: boolean; make: string | null; model: string | null; generation: string | null; confidence: number }
    if (!result.identified || !result.make || !result.model) return null
    return {
      make: result.make,
      model: result.model,
      generation: result.generation,
      commercialYearsInColombia: null,
      confidence: result.confidence,
    }
  },
}
