import colombianVehicles from '../data/colombiaVehicles.json'

export type CatalogOption = { text: string; value: string }

export type VehicleRecord = {
  id: number
  year: number
  make: string
  model: string
  generation?: string
  trany?: string
  cylinders?: number
  displ?: number
  drive?: string
  fuelType?: string
  fuelType1?: string
  fuelType2?: string
  atvType?: string
  evMotor?: number
  comb08?: number
  rangeA?: number
  eng_dscr?: string
  VClass?: string
  colombianSource: string
}

type ColombianReference = {
  id: string
  kind: string
  make: string
  line: string
  displacementCc: number
  years: number[]
}

const rows = colombianVehicles as ColombianReference[]

export const getYears = async (): Promise<CatalogOption[]> =>
  [...new Set(rows.flatMap((row) => row.years))]
    .sort((a, b) => b - a)
    .map((year) => ({ value: String(year), text: String(year) }))

export const getMakes = async (year: string): Promise<CatalogOption[]> =>
  [...new Set(rows.filter((row) => row.years.includes(Number(year))).map((row) => row.make))]
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map((make) => ({ value: make, text: make }))

export const getModels = async (year: string, make: string): Promise<CatalogOption[]> =>
  [...new Set(rows
    .filter((row) => row.years.includes(Number(year)) && row.make === make)
    .map((row) => row.line))]
    .sort((a, b) => a.localeCompare(b, 'es'))
    .map((line) => ({ value: line, text: line }))

export const getVariants = async (year: string, make: string, model: string): Promise<CatalogOption[]> =>
  rows
    .filter((row) => row.years.includes(Number(year)) && row.make === make && row.line === model)
    .map((row) => ({
      value: `${row.id}:${year}`,
      text: `${row.line} · ${row.displacementCc.toLocaleString('es-CO')} cc`,
    }))

export const getVehicle = async (key: string): Promise<VehicleRecord> => {
  const [id, year] = key.split(':')
  const row = rows.find((item) => item.id === id)
  if (!row || !row.years.includes(Number(year))) throw new Error('COLOMBIA_REFERENCE_NOT_FOUND')
  return {
    id: Number(row.id),
    year: Number(year),
    make: row.make,
    model: row.line,
    displ: row.displacementCc / 1000,
    eng_dscr: row.line,
    colombianSource: 'Ministerio de Transporte de Colombia · Base gravable 2027',
  }
}
