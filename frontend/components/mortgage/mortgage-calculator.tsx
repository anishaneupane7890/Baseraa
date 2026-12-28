"use client";

import { Calculator, Percent, Wallet } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface MortgageCalculatorProps {
	initialPrice?: number;
	initialCurrency?: string;
	propertyTitle?: string;
}

interface AmortizationRow {
	year: number;
	principalPaid: number;
	interestPaid: number;
	totalPaid: number;
	endingBalance: number;
}

type DownPaymentMode = "percent" | "amount";

function formatMoney(value: number, currency: string): string {
	const safe = Number.isFinite(value) ? Math.max(0, value) : 0;
	return `${currency} ${new Intl.NumberFormat("en-NP", {
		maximumFractionDigits: 0,
	}).format(Math.round(safe))}`;
}

export function MortgageCalculator({
	initialPrice = 15_000_000,
	initialCurrency = "NPR",
	propertyTitle,
}: MortgageCalculatorProps) {
	const currency = initialCurrency.trim() || "NPR";
	const [propertyPrice, setPropertyPrice] = useState<number>(initialPrice);
	const [downPaymentMode, setDownPaymentMode] = useState<DownPaymentMode>("percent");
	const [downPaymentPercent, setDownPaymentPercent] = useState<number>(20);
	const [downPaymentAmount, setDownPaymentAmount] = useState<number>(
		Math.round(initialPrice * 0.2),
	);
	const [annualInterestRate, setAnnualInterestRate] = useState<number>(10.5);
	const [tenureYears, setTenureYears] = useState<number>(20);

	const effectiveDownPayment = useMemo(() => {
		const safePrice = Math.max(0, propertyPrice);
		if (downPaymentMode === "percent") {
			const clampedPct = Math.min(100, Math.max(0, downPaymentPercent));
			return (safePrice * clampedPct) / 100;
		}
		return Math.min(safePrice, Math.max(0, downPaymentAmount));
	}, [propertyPrice, downPaymentMode, downPaymentPercent, downPaymentAmount]);

	const effectiveDownPaymentPercent = useMemo(() => {
		if (propertyPrice <= 0) return 0;
		return (effectiveDownPayment / propertyPrice) * 100;
	}, [propertyPrice, effectiveDownPayment]);

	const { loanAmount, monthlyEmi, totalInterest, totalPayable, schedule } = useMemo(() => {
		const principal = Math.max(0, propertyPrice - effectiveDownPayment);
		const years = Math.max(1, Math.min(40, Math.round(tenureYears)));
		const months = years * 12;
		const monthlyRate = Math.max(0, annualInterestRate) / 100 / 12;

		if (principal <= 0) {
			return {
				loanAmount: 0,
				monthlyEmi: 0,
				totalInterest: 0,
				totalPayable: 0,
				schedule: [] as AmortizationRow[],
			};
		}

		let emi = 0;
		if (monthlyRate === 0) {
			emi = principal / months;
		} else {
			const factor = Math.pow(1 + monthlyRate, months);
			emi = (principal * monthlyRate * factor) / (factor - 1);
		}

		const rows: AmortizationRow[] = [];
		let balance = principal;
		let totalInterestPaid = 0;

		for (let year = 1; year <= years; year++) {
			let yearlyPrincipal = 0;
			let yearlyInterest = 0;

			for (let m = 0; m < 12; m++) {
				if (balance <= 0.01) break;
				const interestForMonth = balance * monthlyRate;
				const principalForMonth = Math.min(balance, emi - interestForMonth);
				yearlyInterest += interestForMonth;
				yearlyPrincipal += principalForMonth;
				balance = Math.max(0, balance - principalForMonth);
			}

			totalInterestPaid += yearlyInterest;
			rows.push({
				year,
				principalPaid: yearlyPrincipal,
				interestPaid: yearlyInterest,
				totalPaid: yearlyPrincipal + yearlyInterest,
				endingBalance: balance,
			});
		}

		return {
			loanAmount: principal,
			monthlyEmi: emi,
			totalInterest: totalInterestPaid,
			totalPayable: principal + totalInterestPaid,
			schedule: rows,
		};
	}, [propertyPrice, effectiveDownPayment, annualInterestRate, tenureYears]);

	const handleModeChange = (nextMode: DownPaymentMode) => {
		if (nextMode === downPaymentMode) return;
		if (nextMode === "amount") {
			setDownPaymentAmount(Math.round(effectiveDownPayment));
		} else {
			setDownPaymentPercent(Number(effectiveDownPaymentPercent.toFixed(1)));
		}
		setDownPaymentMode(nextMode);
	};

	const principalShare = totalPayable > 0 ? (loanAmount / totalPayable) * 100 : 100;
	const interestShare = totalPayable > 0 ? (totalInterest / totalPayable) * 100 : 0;

	return (
		<div className="flex flex-col gap-6">
			<div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
				{/* Controls Panel */}
				<section
					aria-label="Mortgage parameters"
					className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6 lg:col-span-5">
					<div className="flex items-center justify-between gap-2 border-b border-border/70 pb-3">
						<h2 className="text-base font-semibold text-foreground">Loan Parameters</h2>
						{propertyTitle && (
							<span className="truncate text-xs text-muted-foreground">
								{currency}
							</span>
						)}
					</div>

					{/* Property Price */}
					<div className="flex flex-col gap-2">
						<div className="flex items-center justify-between gap-2">
							<label
								htmlFor="mortgage-price"
								className="text-sm font-medium text-foreground">
								Property Price ({currency})
							</label>
							<span className="font-mono text-xs font-semibold tabular-nums text-primary">
								{formatMoney(propertyPrice, currency)}
							</span>
						</div>
						<input
							id="mortgage-price"
							type="number"
							min={0}
							step={100000}
							value={propertyPrice}
							onChange={(e) =>
								setPropertyPrice(Math.max(0, Number(e.target.value) || 0))
							}
							className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						/>
					</div>

					{/* Down Payment with % / Amount Toggle */}
					<div className="flex flex-col gap-2">
						<div className="flex items-center justify-between gap-2">
							<label
								htmlFor="mortgage-down-payment"
								className="text-sm font-medium text-foreground">
								Down Payment
							</label>
							<div
								role="group"
								aria-label="Down payment mode"
								className="inline-flex rounded-lg border border-border bg-muted p-0.5">
								<Button
									type="button"
									size="xs"
									variant={downPaymentMode === "percent" ? "default" : "ghost"}
									onClick={() => handleModeChange("percent")}
									className="cursor-pointer gap-1">
									<Percent className="size-3" aria-hidden="true" />
									<span>%</span>
								</Button>
								<Button
									type="button"
									size="xs"
									variant={downPaymentMode === "amount" ? "default" : "ghost"}
									onClick={() => handleModeChange("amount")}
									className="cursor-pointer gap-1">
									<Wallet className="size-3" aria-hidden="true" />
									<span>{currency}</span>
								</Button>
							</div>
						</div>

						{downPaymentMode === "percent" ? (
							<div className="flex flex-col gap-1.5">
								<input
									id="mortgage-down-payment"
									type="number"
									min={0}
									max={100}
									step={1}
									value={downPaymentPercent}
									onChange={(e) =>
										setDownPaymentPercent(
											Math.min(100, Math.max(0, Number(e.target.value) || 0)),
										)
									}
									className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
								<p className="font-mono text-xs text-muted-foreground">
									Equals {formatMoney(effectiveDownPayment, currency)}
								</p>
							</div>
						) : (
							<div className="flex flex-col gap-1.5">
								<input
									id="mortgage-down-payment"
									type="number"
									min={0}
									max={propertyPrice}
									step={50000}
									value={downPaymentAmount}
									onChange={(e) =>
										setDownPaymentAmount(
											Math.max(0, Number(e.target.value) || 0),
										)
									}
									className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								/>
								<p className="font-mono text-xs text-muted-foreground">
									Equals {effectiveDownPaymentPercent.toFixed(1)}% of property
									price
								</p>
							</div>
						)}
					</div>

					{/* Interest Rate */}
					<div className="flex flex-col gap-2">
						<div className="flex items-center justify-between gap-2">
							<label
								htmlFor="mortgage-interest"
								className="text-sm font-medium text-foreground">
								Annual Interest Rate (%)
							</label>
							<span className="font-mono text-xs font-semibold tabular-nums text-primary">
								{annualInterestRate.toFixed(2)}%
							</span>
						</div>
						<input
							id="mortgage-interest"
							type="number"
							min={0}
							max={35}
							step={0.25}
							value={annualInterestRate}
							onChange={(e) =>
								setAnnualInterestRate(
									Math.min(35, Math.max(0, Number(e.target.value) || 0)),
								)
							}
							className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						/>
					</div>

					{/* Tenure */}
					<div className="flex flex-col gap-2">
						<div className="flex items-center justify-between gap-2">
							<label
								htmlFor="mortgage-tenure"
								className="text-sm font-medium text-foreground">
								Loan Tenure (Years)
							</label>
							<span className="font-mono text-xs font-semibold tabular-nums text-primary">
								{tenureYears} {tenureYears === 1 ? "year" : "years"}
							</span>
						</div>
						<input
							id="mortgage-tenure"
							type="number"
							min={1}
							max={40}
							step={1}
							value={tenureYears}
							onChange={(e) =>
								setTenureYears(
									Math.min(40, Math.max(1, Number(e.target.value) || 1)),
								)
							}
							className="h-10 w-full rounded-lg border border-input bg-background px-3 font-mono text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						/>
					</div>
				</section>

				{/* Summary Panel */}
				<section
					aria-label="Mortgage summary"
					className="flex flex-col justify-between gap-6 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6 lg:col-span-7">
					<div className="flex flex-col gap-4">
						<div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
							<Calculator className="size-4 text-primary" aria-hidden="true" />
							<span>Estimated Monthly EMI</span>
						</div>

						<p className="font-mono text-3xl font-bold tabular-nums text-foreground sm:text-4xl">
							{formatMoney(monthlyEmi, currency)}
							<span className="ml-1.5 text-sm font-normal text-muted-foreground">
								/ month
							</span>
						</p>

						{/* Visual Principal vs Interest Bar */}
						<div className="flex flex-col gap-2 pt-2">
							<div className="flex h-3 w-full overflow-hidden rounded-full bg-muted">
								<div
									className="bg-primary transition-all duration-300"
									style={{ width: `${principalShare}%` }}
								/>
								<div
									className="bg-status-pending transition-all duration-300"
									style={{ width: `${interestShare}%` }}
								/>
							</div>
							<div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
								<span className="inline-flex items-center gap-1.5">
									<span className="size-2.5 rounded-full bg-primary" />
									Principal ({principalShare.toFixed(1)}%)
								</span>
								<span className="inline-flex items-center gap-1.5">
									<span className="size-2.5 rounded-full bg-status-pending" />
									Interest ({interestShare.toFixed(1)}%)
								</span>
							</div>
						</div>
					</div>

					<dl className="grid grid-cols-1 gap-3 border-t border-border/70 pt-5 sm:grid-cols-3">
						<div className="rounded-lg border border-border/70 bg-background/60 p-3.5">
							<dt className="text-xs text-muted-foreground">Loan Principal</dt>
							<dd className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
								{formatMoney(loanAmount, currency)}
							</dd>
						</div>
						<div className="rounded-lg border border-border/70 bg-background/60 p-3.5">
							<dt className="text-xs text-muted-foreground">Total Interest</dt>
							<dd className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
								{formatMoney(totalInterest, currency)}
							</dd>
						</div>
						<div className="rounded-lg border border-border/70 bg-background/60 p-3.5">
							<dt className="text-xs text-muted-foreground">Total Payable</dt>
							<dd className="mt-1 font-mono text-base font-bold tabular-nums text-foreground">
								{formatMoney(totalPayable, currency)}
							</dd>
						</div>
					</dl>
				</section>
			</div>

			{/* Annual Amortization Schedule */}
			<section
				aria-labelledby="amortization-heading"
				className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 shadow-(--shadow-card) sm:p-6">
				<div className="flex flex-wrap items-center justify-between gap-2">
					<h2
						id="amortization-heading"
						className="text-base font-semibold text-foreground">
						Annual Amortization Schedule
					</h2>
					<span className="text-xs text-muted-foreground">
						{schedule.length} {schedule.length === 1 ? "year" : "years"}
					</span>
				</div>

				{schedule.length === 0 ? (
					<p className="py-6 text-center text-sm text-muted-foreground">
						Enter a property price greater than your down payment to view the annual
						repayment schedule.
					</p>
				) : (
					<div className="overflow-x-auto">
						<table className="w-full border-collapse text-left text-sm">
							<thead>
								<tr className="border-b border-border text-xs font-semibold uppercase tracking-wide text-muted-foreground">
									<th className="py-2.5 pr-4">Year</th>
									<th className="px-4 py-2.5 text-right">Principal Paid</th>
									<th className="px-4 py-2.5 text-right">Interest Paid</th>
									<th className="px-4 py-2.5 text-right">Total Payment</th>
									<th className="py-2.5 pl-4 text-right">Ending Balance</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-border/60 font-mono text-xs tabular-nums">
								{schedule.map((row, index) => (
									<tr
										key={row.year}
										className={cn(
											"transition-colors hover:bg-muted/40",
											index % 2 === 1 && "bg-background/40",
										)}>
										<td className="py-2.5 pr-4 font-semibold text-foreground">
											Year {row.year}
										</td>
										<td className="px-4 py-2.5 text-right text-foreground">
											{formatMoney(row.principalPaid, currency)}
										</td>
										<td className="px-4 py-2.5 text-right text-muted-foreground">
											{formatMoney(row.interestPaid, currency)}
										</td>
										<td className="px-4 py-2.5 text-right font-medium text-foreground">
											{formatMoney(row.totalPaid, currency)}
										</td>
										<td className="py-2.5 pl-4 text-right font-semibold text-foreground">
											{formatMoney(row.endingBalance, currency)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		</div>
	);
}

export default MortgageCalculator;
