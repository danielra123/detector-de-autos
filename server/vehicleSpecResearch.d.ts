import { type WebSpecSource } from './vehicleSpecSearch.js';
export type ResearchedFact = {
    value: string | null;
    sourceUrl: string | null;
};
export type VehicleSpecSummary = {
    overview: string;
    engine: string;
    transmission: string;
    performance: string;
    dimensions: string;
    safety: string;
    commonFaults: string;
    facts: Record<'power' | 'torque' | 'acceleration' | 'topSpeed' | 'gearbox' | 'drivetrain' | 'length' | 'width' | 'height' | 'wheelbase' | 'airbags' | 'abs' | 'stability', ResearchedFact>;
};
export declare function researchColombianVehicleSpecs(make: string, model: string, year?: number, displacementCc?: number): Promise<{
    aiConfigured: boolean;
    summary: VehicleSpecSummary | null;
    configured: boolean;
    sources: WebSpecSource[];
}>;
