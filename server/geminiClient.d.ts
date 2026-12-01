/** Calls Gemini generateContent with per-attempt timeout and automatic fallback on transient errors. */
export declare function generateGeminiJson<T>(apiKey: string, errorPrefix: string, body: Record<string, unknown>): Promise<T | null>;
