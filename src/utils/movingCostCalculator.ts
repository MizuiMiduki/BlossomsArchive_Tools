export interface MovingCostInput {
    rent: number;
    managementFee: number;
    depositMonths: number;
    keyMoneyMonths: number;
    brokerageMonths: number;
    advanceRentMonths: number;
    otherInitialFee: number;
    movingCompanyFee: number;
    furnitureBudget: number;
    monthlyTakeHome: number;
}

export interface MovingCostBreakdownItem {
    label: string;
    amount: number;
}

export interface MovingCostResult {
    monthlyHousing: number;
    depositAmount: number;
    keyMoneyAmount: number;
    brokerageAmount: number;
    advanceRentAmount: number;
    contractTotal: number;
    totalCost: number;
    rentRatioPercent: number;
    recommendedRentMax: number;
    rentJudgment: "comfortable" | "appropriate" | "high" | "unknown";
    breakdown: MovingCostBreakdownItem[];
}

export function clampMovingAmount(val: number, max = 100_000_000): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, Math.round(val));
}

export function clampMovingMonths(val: number, max = 12): number {
    if (!Number.isFinite(val) || val < 0) return 0;
    return Math.min(max, Math.round(val * 100) / 100);
}

export function calculateMovingCost(input: MovingCostInput): MovingCostResult {
    const rent = clampMovingAmount(input.rent);
    const managementFee = clampMovingAmount(input.managementFee);
    const depositMonths = clampMovingMonths(input.depositMonths);
    const keyMoneyMonths = clampMovingMonths(input.keyMoneyMonths);
    const brokerageMonths = clampMovingMonths(input.brokerageMonths);
    const advanceRentMonths = clampMovingMonths(input.advanceRentMonths);
    const otherInitialFee = clampMovingAmount(input.otherInitialFee);
    const movingCompanyFee = clampMovingAmount(input.movingCompanyFee);
    const furnitureBudget = clampMovingAmount(input.furnitureBudget);
    const monthlyTakeHome = clampMovingAmount(input.monthlyTakeHome);

    const monthlyHousing = rent + managementFee;
    const depositAmount = Math.round(rent * depositMonths);
    const keyMoneyAmount = Math.round(rent * keyMoneyMonths);
    const brokerageAmount = Math.round(rent * brokerageMonths);
    const advanceRentAmount = Math.round(monthlyHousing * advanceRentMonths);

    const contractTotal =
        depositAmount +
        keyMoneyAmount +
        brokerageAmount +
        advanceRentAmount +
        otherInitialFee;

    const totalCost = contractTotal + movingCompanyFee + furnitureBudget;

    const recommendedRentMax =
        monthlyTakeHome > 0 ? Math.round(monthlyTakeHome * 0.3) : 0;
    const rentRatioPercent =
        monthlyTakeHome > 0
            ? Math.round((monthlyHousing / monthlyTakeHome) * 1000) / 10
            : 0;

    let rentJudgment: MovingCostResult["rentJudgment"] = "unknown";
    if (monthlyTakeHome > 0) {
        if (rentRatioPercent <= 25) rentJudgment = "comfortable";
        else if (rentRatioPercent <= 30) rentJudgment = "appropriate";
        else rentJudgment = "high";
    }

    const breakdown: MovingCostBreakdownItem[] = [
        { label: `敷金 (${depositMonths}ヶ月)`, amount: depositAmount },
        { label: `礼金 (${keyMoneyMonths}ヶ月)`, amount: keyMoneyAmount },
        { label: `仲介手数料 (${brokerageMonths}ヶ月)`, amount: brokerageAmount },
        { label: `前家賃 (${advanceRentMonths}ヶ月)`, amount: advanceRentAmount },
        { label: "保険・鍵交換・保証料等", amount: otherInitialFee },
        { label: "引越し業者費用", amount: movingCompanyFee },
        { label: "家具・家電購入費", amount: furnitureBudget },
    ];

    return {
        monthlyHousing,
        depositAmount,
        keyMoneyAmount,
        brokerageAmount,
        advanceRentAmount,
        contractTotal,
        totalCost,
        rentRatioPercent,
        recommendedRentMax,
        rentJudgment,
        breakdown,
    };
}
