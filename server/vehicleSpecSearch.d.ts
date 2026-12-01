export type VehicleSpecFacts = {
    power?: string;
    torque?: string;
    acceleration?: string;
};
export type WebSpecSource = {
    title: string;
    url: string;
    excerpt: string;
    domain: string;
    kind: 'fabricante' | 'ficha especializada' | 'video' | 'otra fuente';
    facts: VehicleSpecFacts;
    evidence: string;
};
export declare function searchColombianVehicleSpecs(make: string, model: string, year?: number, displacementCc?: number): Promise<{
    configured: boolean;
    sources: WebSpecSource[];
}>;
