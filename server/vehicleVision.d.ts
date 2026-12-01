export type CloudVehicleIdentification = {
    identified: boolean;
    make: string | null;
    model: string | null;
    generation: string | null;
    confidence: number;
};
export declare function identifyVehicleFromImage(imageData: string): Promise<CloudVehicleIdentification>;
