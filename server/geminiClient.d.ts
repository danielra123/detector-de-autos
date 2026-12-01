/** Calls Gemini generateContent with automatic fallback on transient overload or rate-limit errors. */
export declare function generateGeminiJson<T>(apiKey: string, errorPrefix: string, body: Record<string, unknown>): Promise<T | null>;
