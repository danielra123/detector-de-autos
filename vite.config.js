import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { researchColombianVehicleSpecs } from './server/vehicleSpecResearch.js';
import { identifyVehicleFromImage } from './server/vehicleVision.js';
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, '.', '');
    const runtime = globalThis;
    if (runtime.process?.env) {
        if (env.TAVILY_API_KEY)
            runtime.process.env.TAVILY_API_KEY = env.TAVILY_API_KEY;
        if (env.GEMINI_API_KEY)
            runtime.process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
        if (env.GEMINI_MODEL)
            runtime.process.env.GEMINI_MODEL = env.GEMINI_MODEL;
    }
    return {
        plugins: [react(), {
                name: 'local-colombian-vehicle-spec-search',
                configureServer(server) {
                    server.middlewares.use('/api/vehicle-specs', async (incoming, outgoing) => {
                        const request = incoming;
                        const response = outgoing;
                        response.setHeader('Content-Type', 'application/json; charset=utf-8');
                        if (request.method !== 'GET') {
                            response.statusCode = 405;
                            response.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
                            return;
                        }
                        const url = new URL(request.url ?? '/', 'http://localhost');
                        const make = url.searchParams.get('make') ?? '';
                        const model = url.searchParams.get('model') ?? '';
                        const yearValue = url.searchParams.has('year') ? Number(url.searchParams.get('year')) : undefined;
                        const displacementValue = url.searchParams.has('displacementCc') ? Number(url.searchParams.get('displacementCc')) : undefined;
                        if (!make || !model || (yearValue !== undefined && !Number.isInteger(yearValue)) || make.length > 80 || model.length > 120 || (displacementValue !== undefined && (!Number.isInteger(displacementValue) || displacementValue < 1 || displacementValue > 15000))) {
                            response.statusCode = 400;
                            response.end(JSON.stringify({ error: 'INVALID_VEHICLE_REFERENCE' }));
                            return;
                        }
                        try {
                            response.end(JSON.stringify(await researchColombianVehicleSpecs(make, model, yearValue, displacementValue)));
                        }
                        catch {
                            response.statusCode = 502;
                            response.end(JSON.stringify({ error: 'SOURCE_SEARCH_FAILED' }));
                        }
                    });
                    server.middlewares.use('/api/identify-vehicle', async (incoming, outgoing) => {
                        const request = incoming;
                        const response = outgoing;
                        response.setHeader('Content-Type', 'application/json; charset=utf-8');
                        if (request.method !== 'POST') {
                            response.statusCode = 405;
                            response.end(JSON.stringify({ error: 'METHOD_NOT_ALLOWED' }));
                            return;
                        }
                        try {
                            const bodyText = await new Promise((resolve, reject) => {
                                const chunks = [];
                                let totalBytes = 0;
                                request.on('data', (chunk) => {
                                    if (!chunk)
                                        return;
                                    totalBytes += chunk.byteLength;
                                    if (totalBytes > 1_100_000)
                                        reject(new Error('BODY_TOO_LARGE'));
                                    else
                                        chunks.push(chunk);
                                });
                                request.on('end', () => {
                                    const body = new Uint8Array(totalBytes);
                                    let offset = 0;
                                    chunks.forEach((chunk) => { body.set(chunk, offset); offset += chunk.byteLength; });
                                    resolve(new TextDecoder().decode(body));
                                });
                                request.on('error', reject);
                            });
                            const imageData = JSON.parse(bodyText).imageData;
                            if (typeof imageData !== 'string' || imageData.length > 1_100_000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(imageData)) {
                                response.statusCode = 400;
                                response.end(JSON.stringify({ error: 'INVALID_IMAGE' }));
                                return;
                            }
                            response.end(JSON.stringify(await identifyVehicleFromImage(imageData)));
                        }
                        catch (error) {
                            const code = error instanceof Error ? error.message : '';
                            response.statusCode = code === 'GEMINI_API_KEY_NOT_CONFIGURED' ? 503 : 502;
                            response.end(JSON.stringify({ error: code === 'GEMINI_API_KEY_NOT_CONFIGURED' ? code : 'VEHICLE_IDENTIFICATION_FAILED' }));
                        }
                    });
                },
            }],
    };
});
