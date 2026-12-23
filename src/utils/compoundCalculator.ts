export interface CompoundInput {
    initialAmount: number;
    monthlyAmount: number;
    annualRatePercent: number;
    years: number;
}

export interface CompoundYearRow {
    year: number;
    principalTotal: number;
    interestTotal: number;
    balance: number;
}

export interface CompoundResult {
    finalBalance: number;
    totalPrincipal: number;
    totalInterest: number;
    yearlyRows: CompoundYearRow[];
}

export interface LoanInput {
    loanAmount: number;
    annualRatePercent: number;
    years: number;
}

export interface LoanResult {
    monthlyPayment: number;
    totalPayment: number;
    totalInterest: number;
}

export function clampFinite(val: number, min: number, max: number, fallback: number): number {
    if (!Number.isFinite(val)) return fallback;
    return Math.max(min, Math.min(max, val));
}

/**
 * 複利・積立シミュレーション（月次複利計算）
 */
export function calculateCompoundSavings(input: CompoundInput): CompoundResult {
    const initial = clampFinite(input.initialAmount, 0, 1_000_000_000, 0);
    const monthly = clampFinite(input.monthlyAmount, 0, 100_000_000, 0);
    const annualRate = clampFinite(input.annualRatePercent, 0, 100, 0) / 100;
    const years = Math.round(clampFinite(input.years, 1, 60, 10));
    const monthlyRate = annualRate / 12;

    let balance = initial;
    let principal = initial;
    const yearlyRows: CompoundYearRow[] = [];

    for (let y = 1; y <= years; y++) {
        for (let m = 0; m < 12; m++) {
            balance = balance * (1 + monthlyRate) + monthly;
            principal += monthly;
        }
        const roundedBalance = Math.round(balance);
        const roundedPrincipal = Math.round(principal);
        yearlyRows.push({
            year: y,
            principalTotal: roundedPrincipal,
            interestTotal: Math.max(0, roundedBalance - roundedPrincipal),
            balance: roundedBalance,
        });
    }

    const last = yearlyRows[yearlyRows.length - 1];
    return {
        finalBalance: last?.balance ?? Math.round(initial),
        totalPrincipal: last?.principalTotal ?? Math.round(initial),
        totalInterest: last?.interestTotal ?? 0,
        yearlyRows,
    };
}

/**
 * 元利均等返済のローン毎月返済額・総利息を計算する
 */
export function calculateLoanRepayment(input: LoanInput): LoanResult {
    const principal = clampFinite(input.loanAmount, 0, 1_000_000_000, 0);
    const annualRate = clampFinite(input.annualRatePercent, 0, 100, 0) / 100;
    const years = Math.round(clampFinite(input.years, 1, 50, 35));
    const months = years * 12;
    const r = annualRate / 12;

    if (principal === 0) {
        return { monthlyPayment: 0, totalPayment: 0, totalInterest: 0 };
    }

    let monthlyPayment = 0;
    if (r === 0) {
        monthlyPayment = principal / months;
    } else {
        const factor = Math.pow(1 + r, months);
        monthlyPayment = (principal * r * factor) / (factor - 1);
    }

    const roundedMonthly = Math.round(monthlyPayment);
    const totalPayment = Math.round(monthlyPayment * months);
    const totalInterest = Math.max(0, totalPayment - Math.round(principal));

    return {
        monthlyPayment: roundedMonthly,
        totalPayment,
        totalInterest,
    };
}
