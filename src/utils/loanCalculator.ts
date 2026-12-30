export type RepaymentMethod = "equal_payment" | "equal_principal";

export interface LoanInput {
    principalManYen: number; // 借入額（万円）
    annualRatePercent: number; // 年利（%）
    years: number; // 返済期間（年）
    method: RepaymentMethod;
}

export interface LoanYearRow {
    year: number;
    yearlyPaymentYen: number;
    principalPaidYen: number;
    interestPaidYen: number;
    remainingBalanceYen: number;
}

export interface LoanSummary {
    principalYen: number;
    firstMonthPaymentYen: number;
    lastMonthPaymentYen: number;
    totalPaymentYen: number;
    totalInterestYen: number;
    yearlySchedule: LoanYearRow[];
}

export function clampLoanPrincipalMan(val: number): number {
    if (!Number.isFinite(val)) return 3000;
    return Math.min(50000, Math.max(1, Math.round(val)));
}

export function clampLoanRatePercent(val: number): number {
    if (!Number.isFinite(val)) return 1.0;
    return Math.min(25, Math.max(0, Math.round(val * 100) / 100));
}

export function clampLoanYears(val: number): number {
    if (!Number.isFinite(val)) return 35;
    return Math.min(50, Math.max(1, Math.round(val)));
}

export function calculateLoanSimulation(input: LoanInput): LoanSummary {
    const principalYen = clampLoanPrincipalMan(input.principalManYen) * 10000;
    const annualRate = clampLoanRatePercent(input.annualRatePercent) / 100;
    const years = clampLoanYears(input.years);
    const months = years * 12;
    const monthlyRate = annualRate / 12;

    let balance = principalYen;
    let totalPayment = 0;
    let totalInterest = 0;
    let firstMonth = 0;
    let lastMonth = 0;

    const fixedMonthlyEqual =
        monthlyRate === 0
            ? principalYen / months
            : (principalYen * monthlyRate * Math.pow(1 + monthlyRate, months)) /
              (Math.pow(1 + monthlyRate, months) - 1);
    const fixedMonthlyPrincipal = principalYen / months;

    const yearlySchedule: LoanYearRow[] = [];

    for (let y = 1; y <= years; y++) {
        let yearPay = 0;
        let yearPrin = 0;
        let yearInt = 0;

        for (let m = 1; m <= 12; m++) {
            const idx = (y - 1) * 12 + m;
            const interest = balance * monthlyRate;
            let principalPart = 0;
            let payment = 0;

            if (input.method === "equal_payment") {
                payment = idx === months ? balance + interest : fixedMonthlyEqual;
                principalPart = Math.min(balance, Math.max(0, payment - interest));
            } else {
                principalPart = idx === months ? balance : Math.min(balance, fixedMonthlyPrincipal);
                payment = principalPart + interest;
            }

            balance = Math.max(0, balance - principalPart);
            totalPayment += payment;
            totalInterest += interest;
            yearPay += payment;
            yearPrin += principalPart;
            yearInt += interest;

            if (idx === 1) firstMonth = payment;
            if (idx === months) lastMonth = payment;
        }

        yearlySchedule.push({
            year: y,
            yearlyPaymentYen: Math.round(yearPay),
            principalPaidYen: Math.round(yearPrin),
            interestPaidYen: Math.round(yearInt),
            remainingBalanceYen: Math.round(balance),
        });
    }

    return {
        principalYen,
        firstMonthPaymentYen: Math.round(firstMonth),
        lastMonthPaymentYen: Math.round(lastMonth),
        totalPaymentYen: Math.round(totalPayment),
        totalInterestYen: Math.round(totalInterest),
        yearlySchedule,
    };
}
