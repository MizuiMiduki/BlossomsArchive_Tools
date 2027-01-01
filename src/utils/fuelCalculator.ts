export interface DriveCostResult {
    litersNeeded: number;
    fuelCostYen: number;
    tollYen: number;
    totalCostYen: number;
    perPersonYen: number;
}

export function clampDriveNumber(val: number, max = 1_000_000): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, val);
}

export function calculateDriveCost(
    distanceKm: number,
    fuelEfficiencyKmL: number,
    gasPricePerLiter: number,
    highwayTollYen = 0,
    passengers = 1,
): DriveCostResult {
    const dist = clampDriveNumber(distanceKm, 1_000_000);
    const eff = clampDriveNumber(fuelEfficiencyKmL, 500);
    const price = clampDriveNumber(gasPricePerLiter, 5000);
    const toll = Math.round(clampDriveNumber(highwayTollYen, 10_000_000));
    const people = Math.max(1, Math.min(100, Math.round(clampDriveNumber(passengers, 100)) || 1));

    const litersNeeded = eff > 0 ? dist / eff : 0;
    const fuelCostYen = Math.round(litersNeeded * price);
    const totalCostYen = fuelCostYen + toll;
    const perPersonYen = Math.round(totalCostYen / people);

    return {
        litersNeeded,
        fuelCostYen,
        tollYen: toll,
        totalCostYen,
        perPersonYen,
    };
}
