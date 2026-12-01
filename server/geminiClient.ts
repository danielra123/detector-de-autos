declare const process: { env?: Record<string, string | undefined> }

type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>
}

const DEFAULT_FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite']
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504])

/** Calls Gemini generateContent with automatic fallback on transient overload or rate-limit errors. */
export async function generateGeminiJson<T>(
  apiKey: string,
  errorPrefix: string,
  body: Record<string, unknown>,
): Promise<T | null> {
  const primary = process.env?.GEMINI_MODEL?.trim()
  const models = Array.from(new Set([primary, ...DEFAULT_FALLBACK_MODELS].filter((model): model is string => Boolean(model))))

  let lastStatus = 502
  for (const model of models) {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

    if (response.ok) {
      const payload = await response.json() as GeminiResponse
      const outputText = payload.candidates?.[0]?.content?.parts?.find((part) => !part.thought && part.text)?.text
      return outputText ? JSON.parse(outputText) as T : null
    }

    lastStatus = response.status
    const errorBody = await response.text().catch(() => '')
    console.error(`${errorPrefix} (${model}) error:`, response.status, errorBody)
    if (!RETRYABLE_STATUSES.has(response.status)) break
  }

  throw new Error(`${errorPrefix}_${lastStatus}`)
}
