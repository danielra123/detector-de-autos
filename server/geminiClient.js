const DEFAULT_FALLBACK_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504]);
const ATTEMPT_TIMEOUT_MS = 12_000;
/** Calls Gemini generateContent with per-attempt timeout and automatic fallback on transient errors. */
export async function generateGeminiJson(apiKey, errorPrefix, body) {
    const primary = process.env?.GEMINI_MODEL?.trim();
    const models = Array.from(new Set([primary, ...DEFAULT_FALLBACK_MODELS].filter((model) => Boolean(model))));
    let lastStatus = 504;
    for (let index = 0; index < models.length; index++) {
        const model = models[index];
        const timeoutMs = index === models.length - 1 ? 20_000 : ATTEMPT_TIMEOUT_MS;
        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
                method: 'POST',
                headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
                body: JSON.stringify(body),
                signal: AbortSignal.timeout(timeoutMs),
            });
            if (response.ok) {
                const payload = await response.json();
                const outputText = payload.candidates?.[0]?.content?.parts?.find((part) => !part.thought && part.text)?.text;
                return outputText ? JSON.parse(outputText) : null;
            }
            lastStatus = response.status;
            const errorBody = await response.text().catch(() => '');
            console.error(`${errorPrefix} (${model}) error:`, response.status, errorBody);
            if (!RETRYABLE_STATUSES.has(response.status))
                break;
        }
        catch (error) {
            lastStatus = 504;
            console.error(`${errorPrefix} (${model}) request failed:`, error instanceof Error ? error.message : error);
        }
    }
    throw new Error(`${errorPrefix}_${lastStatus}`);
}
