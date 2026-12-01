export type VehicleSpecSource = { title: string; url: string; excerpt: string; domain: string; kind: 'fabricante' | 'ficha especializada' | 'video' | 'otra fuente'; facts: { power?: string; torque?: string; acceleration?: string }; evidence?: string }
export type ResearchedFact = { value: string | null; sourceUrl: string | null }
export type VehicleSpecSummary = {
  overview: string; engine: string; transmission: string; performance: string; dimensions: string; safety: string; commonFaults: string
  facts: Record<'power' | 'torque' | 'acceleration' | 'topSpeed' | 'gearbox' | 'drivetrain' | 'length' | 'width' | 'height' | 'wheelbase' | 'airbags' | 'abs' | 'stability', ResearchedFact>
}
export type VehicleSpecSearchResult = { configured: boolean; aiConfigured: boolean; sources: VehicleSpecSource[]; summary: VehicleSpecSummary | null }

export async function findVehicleSpecSources(make: string, model: string, year?: number, displacementCc?: number): Promise<VehicleSpecSearchResult> {
  const params = new URLSearchParams({ make, model })
  if (year) params.set('year', String(year))
  if (displacementCc) params.set('displacementCc', String(displacementCc))
  const response = await fetch(`/api/vehicle-specs?${params}`)
  if (!response.ok) throw new Error('VEHICLE_SPEC_SEARCH_FAILED')
  return response.json() as Promise<VehicleSpecSearchResult>
}
