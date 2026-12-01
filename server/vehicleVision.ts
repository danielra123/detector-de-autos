import { generateGeminiJson } from './geminiClient.js'

export type CloudVehicleIdentification = {
  identified: boolean
  make: string | null
  model: string | null
  generation: string | null
  confidence: number
}

declare const process: { env?: Record<string, string | undefined> }

const schema = {
  type: 'object',
  properties: {
    make: { type: 'string' },
    model: { type: 'string' },
    generation: { type: 'string' },
    confidence: { type: 'number' },
  },
  required: ['make', 'model', 'generation', 'confidence'],
  additionalProperties: false,
}

export async function identifyVehicleFromImage(imageData: string): Promise<CloudVehicleIdentification> {
  const apiKey = process.env?.GEMINI_API_KEY
  if (!apiKey) throw new Error('GEMINI_API_KEY_NOT_CONFIGURED')
  const imageBase64 = imageData.slice('data:image/jpeg;base64,'.length)

  const result = await generateGeminiJson<{ make?: string; model?: string; generation?: string; confidence?: number }>(
    apiKey,
    'GEMINI_VISION',
    {
      systemInstruction: { parts: [{ text: 'Eres un asistente de identificación visual automotriz enfocado en vehículos que circulan en Colombia. Analiza solamente el vehículo visible. No uses la matrícula para inferir identidad. No inventes. Si hay duda, deja make, model o generation como cadena vacía y confidence menor a 0.7. Responde en español.' }] },
      contents: [{ role: 'user', parts: [
        { text: 'Identifica marca, modelo y generación visibles. Devuelve los campos vacíos si no se distinguen con certeza.' },
        { inline_data: { mime_type: 'image/jpeg', data: imageBase64 } },
      ] }],
      generationConfig: { responseMimeType: 'application/json', responseJsonSchema: schema, maxOutputTokens: 2048, temperature: 0.1 },
    },
  )
  if (!result) return { identified: false, make: null, model: null, generation: null, confidence: 0 }

  const confidence = Number.isFinite(result.confidence) ? Math.min(1, Math.max(0, result.confidence!)) : 0
  const make = typeof result.make === 'string' && result.make.trim() ? result.make.trim() : null
  const model = typeof result.model === 'string' && result.model.trim() ? result.model.trim() : null
  const generation = typeof result.generation === 'string' && result.generation.trim() ? result.generation.trim() : null
  const identified = Boolean(make && model && confidence >= 0.7)

  return {
    identified,
    make: identified ? make : null,
    model: identified ? model : null,
    generation: identified ? generation : null,
    confidence,
  }
}
