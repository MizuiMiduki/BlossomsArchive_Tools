export interface SalaryCalcInput {
    annualIncomeMan: number; // 額面年収（万円）
    isOver40: boolean; // 介護保険対象（40〜64歳）
    bonusMonths: number; // 賞与月数（0〜6）
}

export interface SalaryCalcResult {
    annualGross: number;
    monthlyGross: number;
    bonusGross: number;
    healthInsurance: number;
    nursingInsurance: number;
    pensionInsurance: number;
    employmentInsurance: number;
    socialInsuranceTotal: number;
    employmentIncomeDeduction: number;
    taxableIncomeForIncomeTax: number;
    incomeTax: number;
    residentTax: number;
    totalDeduction: number;
    annualTakeHome: number;
    monthlyTakeHomeNoBonus: number;
    takeHomeRatePct: number;
}

export const SALARY_PRESETS_MAN: ReadonlyArray<number> = [300, 400, 500, 600, 800, 1000];

export function clampAnnualMan(raw: number): number {
    if (!Number.isFinite(raw)) return 400;
    return Math.max(100, Math.min(3000, Math.round(raw)));
}

export function clampBonusMonths(raw: number): number {
    if (!Number.isFinite(raw)) return 2;
    return Math.max(0, Math.min(8, Math.round(raw * 2) / 2));
}

function calcEmploymentIncomeDeduction(gross: number): number {
    if (gross <= 1_625_000) return 550_000;
    if (gross <= 1_800_000) return Math.round(gross * 0.4 - 100_000);
    if (gross <= 3_600_000) return Math.round(gross * 0.3 + 80_000);
    if (gross <= 6_600_000) return Math.round(gross * 0.2 + 440_000);
    if (gross <= 8_500_000) return Math.round(gross * 0.1 + 1_100_000);
    return 1_950_000;
}

function calcProgressiveIncomeTax(taxable: number): number {
    if (taxable <= 0) return 0;
    let baseTax = 0;
    if (taxable <= 1_950_000) baseTax = taxable * 0.05;
    else if (taxable <= 3_300_000) baseTax = taxable * 0.1 - 97_500;
    else if (taxable <= 6_950_000) baseTax = taxable * 0.2 - 427_500;
    else if (taxable <= 9_000_000) baseTax = taxable * 0.23 - 636_000;
    else if (taxable <= 18_000_000) baseTax = taxable * 0.33 - 1_536_000;
    else if (taxable <= 40_000_000) baseTax = taxable * 0.4 - 2_796_000;
    else baseTax = taxable * 0.45 - 4_796_000;
    // 復興特別所得税 (2.1%) 込みの概算
    return Math.round(baseTax * 1.021);
}

/**
 * 日本の一般的な給与所得者向け手取り概算（東京都・協会けんぽ目安、扶養控除なし前提）
 */
export function calculateSalaryTakeHome(input: SalaryCalcInput): SalaryCalcResult {
    const annualMan = clampAnnualMan(input.annualIncomeMan);
    const bonusMonths = clampBonusMonths(input.bonusMonths);
    const annualGross = annualMan * 10_000;

    const totalMonths = 12 + bonusMonths;
    const monthlyGross = Math.round(annualGross / totalMonths);
    const bonusGross = Math.max(0, annualGross - monthlyGross * 12);

    // 社会保険料（標準報酬上限を考慮した概算料率：本人負担分）
    const healthBase = Math.min(annualGross, 16_680_000);
    const pensionBase = Math.min(annualGross, 7_800_000);

    const healthInsurance = Math.round(healthBase * 0.0499);
    const nursingInsurance = input.isOver40 ? Math.round(healthBase * 0.008) : 0;
    const pensionInsurance = Math.round(pensionBase * 0.0915);
    const employmentInsurance = Math.round(annualGross * 0.006);

    const socialInsuranceTotal =
        healthInsurance + nursingInsurance + pensionInsurance + employmentInsurance;

    const employmentIncomeDeduction = calcEmploymentIncomeDeduction(annualGross);
    const netEmploymentIncome = Math.max(0, annualGross - employmentIncomeDeduction);

    // 基礎控除（所得税: 48万円 / 住民税: 43万円）
    const taxableIncomeForIncomeTax = Math.max(
        0,
        Math.floor((netEmploymentIncome - socialInsuranceTotal - 480_000) / 1000) * 1000,
    );
    const taxableIncomeForResidentTax = Math.max(
        0,
        Math.floor((netEmploymentIncome - socialInsuranceTotal - 430_000) / 1000) * 1000,
    );

    const incomeTax = calcProgressiveIncomeTax(taxableIncomeForIncomeTax);
    // 住民税（所得割10% + 均等割5,000円の概算）
    const residentTax =
        taxableIncomeForResidentTax > 0
            ? Math.round(taxableIncomeForResidentTax * 0.1 + 5_000)
            : 0;

    const totalDeduction = socialInsuranceTotal + incomeTax + residentTax;
    const annualTakeHome = Math.max(0, annualGross - totalDeduction);
    const takeHomeRate = annualGross > 0 ? annualTakeHome / annualGross : 0;
    const monthlyTakeHomeNoBonus = Math.round(monthlyGross * takeHomeRate);

    return {
        annualGross,
        monthlyGross,
        bonusGross,
        healthInsurance,
        nursingInsurance,
        pensionInsurance,
        employmentInsurance,
        socialInsuranceTotal,
        employmentIncomeDeduction,
        taxableIncomeForIncomeTax,
        incomeTax,
        residentTax,
        totalDeduction,
        annualTakeHome,
        monthlyTakeHomeNoBonus,
        takeHomeRatePct: Math.round(takeHomeRate * 1000) / 10,
    };
}
