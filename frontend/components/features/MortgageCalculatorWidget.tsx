"use client";

import { useEffect, useState } from "react";
import { mortgageApi } from "@/lib/api/endpoints";
import { CURRENCY_OPTIONS, DEFAULT_CURRENCY } from "@/lib/constants";
import { formatMoney, MAX_NUMERIC_15_2, toNumeric2Decimal } from "@/lib/format";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import type { DownPaymentMode, MortgageQuoteResult } from "@/lib/types";
import { Button } from "@/components/ui/Button";
import { Alert, Card } from "@/components/ui/Feedback";
import { Field, Input, Select } from "@/components/ui/Input";

export function MortgageCalculatorWidget({
  initialPrice = "15000000",
  initialCurrency = DEFAULT_CURRENCY,
  propertyId = null,
  propertyTitle,
  compact = false,
  onSaved,
}: {
  initialPrice?: string;
  initialCurrency?: string;
  propertyId?: string | null;
  propertyTitle?: string;
  compact?: boolean;
  onSaved?: () => void;
}) {
  const { user } = useAuth();
  const toast = useToast();

  const [currencyCode, setCurrencyCode] = useState(initialCurrency);
  const [price, setPrice] = useState(String(Math.round(Number(initialPrice) || 15000000)));
  const [downMode, setDownMode] = useState<DownPaymentMode>("percent");
  const [downValue, setDownValue] = useState("20");
  const [interestRate, setInterestRate] = useState("10.5");
  const [tenureYears, setTenureYears] = useState(20);
  const [label, setLabel] = useState(propertyTitle ?? "");

  const [quote, setQuote] = useState<MortgageQuoteResult | null>(null);
  const [quoteKey, setQuoteKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [showAllYears, setShowAllYears] = useState(false);

  const priceTrimmed = price.trim();
  const downTrimmed = downValue.trim();
  const rateTrimmed = interestRate.trim();
  const numPrice = Number(priceTrimmed);
  const numDown = Number(downTrimmed);
  const numRate = Number(rateTrimmed);

  const validationError = !priceTrimmed || !Number.isFinite(numPrice) || numPrice <= 0
    ? "Enter a valid property price greater than 0."
    : numPrice > MAX_NUMERIC_15_2
      ? "Property price exceeds the maximum supported amount."
      : !downTrimmed ||
          !Number.isFinite(numDown) ||
          (downMode === "percent" && (numDown <= 0 || numDown >= 100)) ||
          (downMode === "amount" && (numDown < 0 || numDown >= numPrice || numDown > MAX_NUMERIC_15_2))
        ? downMode === "percent"
          ? "Down payment % must be between 0 and 100."
          : "Down payment amount must be between 0 and the property price."
        : !rateTrimmed || !Number.isFinite(numRate) || numRate < 0 || numRate > 100
          ? "Interest rate must be between 0% and 100%."
          : null;

  const inputKey = `${currencyCode}|${priceTrimmed}|${downMode}|${downTrimmed}|${rateTrimmed}|${tenureYears}|${compact ? "c" : "f"}`;
  const isQuoteCurrent = quoteKey === inputKey;
  const error = validationError ?? (isQuoteCurrent ? apiError : null);
  const activeQuote = validationError || !isQuoteCurrent ? null : quote;

  useEffect(() => {
    if (validationError) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setApiError(null);
      try {
        const res = await mortgageApi.quote({
          currencyCode,
          propertyPrice: toNumeric2Decimal(priceTrimmed),
          downPaymentMode: downMode,
          downPaymentValue: toNumeric2Decimal(downTrimmed),
          annualInterestRate: toNumeric2Decimal(rateTrimmed),
          loanTenureYears: tenureYears,
          includeSchedule: !compact,
        });
        if (active) {
          setQuote(res);
          setQuoteKey(inputKey);
        }
      } catch (err) {
        if (active) {
          setApiError(
            err instanceof Error
              ? err.message
              : "Unable to compute mortgage quote.",
          );
          setQuote(null);
          setQuoteKey(inputKey);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 280);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [validationError, inputKey, currencyCode, priceTrimmed, downMode, downTrimmed, rateTrimmed, tenureYears, compact]);

  const handleSave = async () => {
    if (!user) {
      toast.info("Sign in to save mortgage analyses to your dashboard.");
      return;
    }
    if (validationError || !activeQuote || !isQuoteCurrent) {
      toast.error(
        validationError ?? "Please wait for a valid mortgage quote before saving.",
      );
      return;
    }
    setSaving(true);
    try {
      await mortgageApi.save({
        propertyId,
        label: label.trim() || null,
        currencyCode,
        propertyPrice: toNumeric2Decimal(priceTrimmed),
        downPaymentMode: downMode,
        downPaymentValue: toNumeric2Decimal(downTrimmed),
        annualInterestRate: toNumeric2Decimal(rateTrimmed),
        loanTenureYears: tenureYears,
      });
      toast.success("Mortgage analysis saved.");
      onSaved?.();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save analysis.",
      );
    } finally {
      setSaving(false);
    }
  };

  const principalShare = activeQuote
    ? (Number(activeQuote.loanPrincipal) / Math.max(1, Number(activeQuote.totalPayable))) * 100
    : 50;

  const scheduleRows = activeQuote?.yearlySchedule
    ? showAllYears
      ? activeQuote.yearlySchedule
      : activeQuote.yearlySchedule.slice(0, 6)
    : [];

  return (
    <div className="flex flex-col gap-6">
      <div
        className={`grid grid-cols-1 gap-6 ${
          compact ? "" : "lg:grid-cols-12 lg:items-start"
        }`}
      >
        {/* Inputs */}
        <Card className={`p-5 sm:p-6 flex flex-col gap-5 ${compact ? "" : "lg:col-span-7"}`}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Field label="Currency" htmlFor="mort-currency">
              <Select
                id="mort-currency"
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Property Price" htmlFor="mort-price" className="sm:col-span-2">
              <Input
                id="mort-price"
                type="number"
                min="1"
                step="any"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="font-mono-num"
              />
            </Field>
          </div>

          {!compact && (
            <div className="flex flex-wrap gap-2">
              {["5000000", "15000000", "25000000", "40000000"].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setPrice(preset)}
                  className={`rounded-full border px-3 py-1 font-mono-num text-[12px] cursor-pointer transition-colors ${
                    price === preset
                      ? "border-primary bg-olive-tint text-ink"
                      : "border-outline text-ink-secondary hover:text-ink"
                  }`}
                >
                  {formatMoney(preset, currencyCode)}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Down Payment" htmlFor="mort-down">
              <div className="flex gap-2">
                <Input
                  id="mort-down"
                  type="number"
                  min="0"
                  step="any"
                  value={downValue}
                  onChange={(e) => setDownValue(e.target.value)}
                  className="font-mono-num"
                />
                <div className="inline-flex shrink-0 rounded-[10px] border border-outline bg-surface-secondary p-1">
                  {(["percent", "amount"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        if (m === downMode) return;
                        setDownMode(m);
                        setDownValue(
                          m === "percent"
                            ? "20"
                            : Number.isFinite(numPrice) && numPrice > 0
                              ? String(Math.round(numPrice * 0.2))
                              : "0",
                        );
                      }}
                      className={`rounded-[7px] px-2.5 text-[12px] font-medium cursor-pointer transition-colors ${
                        downMode === m
                          ? "bg-primary text-on-primary"
                          : "text-ink-secondary hover:text-ink"
                      }`}
                    >
                      {m === "percent" ? "%" : currencyCode}
                    </button>
                  ))}
                </div>
              </div>
            </Field>

            <Field label="Annual Interest Rate (%)" htmlFor="mort-rate">
              <Input
                id="mort-rate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="font-mono-num"
              />
            </Field>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label
                htmlFor="mort-tenure"
                className="text-[12px] font-medium text-ink-secondary"
              >
                Loan Tenure
              </label>
              <span className="font-mono-num text-[13px] font-semibold text-ink">
                {tenureYears} years ({tenureYears * 12} mo)
              </span>
            </div>
            <input
              id="mort-tenure"
              type="range"
              min={1}
              max={40}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="baseraa-range w-full"
            />
            <div className="flex gap-2">
              {[10, 15, 20, 25, 30].map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setTenureYears(yr)}
                  className={`rounded-[6px] border px-2.5 py-1 font-mono-num text-[12px] cursor-pointer transition-colors ${
                    tenureYears === yr
                      ? "border-primary bg-primary text-on-primary"
                      : "border-outline bg-surface-secondary text-ink-secondary hover:text-ink"
                  }`}
                >
                  {yr}y
                </button>
              ))}
            </div>
          </div>

          {!compact && (
            <Field
              label="Save Snapshot Label (optional)"
              htmlFor="mort-label"
              hint="Save to compare scenarios in your Buyer Workspace."
            >
              <Input
                id="mort-label"
                placeholder="e.g. Lalitpur Villa — 20% down"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </Field>
          )}
        </Card>

        {/* Breakdown summary */}
        <Card className={`p-5 sm:p-6 flex flex-col gap-5 ${compact ? "" : "lg:col-span-5"}`}>
          {error && <Alert tone="error" message={error} />}

          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-medium text-ink-secondary">
              Estimated Monthly EMI
            </span>
            <p className="font-mono-num text-[32px] font-semibold tracking-tight text-ink">
              {!validationError && (loading || !isQuoteCurrent)
                ? "Calculating…"
                : activeQuote
                  ? formatMoney(activeQuote.monthlyEmi, activeQuote.currencyCode)
                  : "—"}
            </p>
            <span className="text-[12px] text-ink-secondary">
              Computed by Baseraa backend amortization engine
            </span>
          </div>

          {activeQuote && (
            <>
              <div className="flex flex-col gap-2">
                <div className="flex h-3 w-full overflow-hidden rounded-full bg-surface-secondary">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, principalShare))}%` }}
                  />
                  <div className="h-full flex-1 bg-status-pending/70" />
                </div>
                <div className="flex justify-between text-[12px] text-ink-secondary">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                    Principal ({principalShare.toFixed(0)}%)
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-status-pending/70" />
                    Interest ({(100 - principalShare).toFixed(0)}%)
                  </span>
                </div>
              </div>

              <dl className="divide-y divide-outline border-y border-outline text-[13px]">
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-secondary">Down Payment ({activeQuote.downPaymentPercent}%)</dt>
                  <dd className="font-mono-num font-medium text-ink">
                    {formatMoney(activeQuote.downPaymentAmount, activeQuote.currencyCode)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-secondary">Loan Principal (LTV {activeQuote.ltvPercent}%)</dt>
                  <dd className="font-mono-num font-medium text-ink">
                    {formatMoney(activeQuote.loanPrincipal, activeQuote.currencyCode)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-ink-secondary">Total Interest</dt>
                  <dd className="font-mono-num font-medium text-ink">
                    {formatMoney(activeQuote.totalInterest, activeQuote.currencyCode)}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="font-medium text-ink">Total Payable</dt>
                  <dd className="font-mono-num font-semibold text-primary">
                    {formatMoney(activeQuote.totalPayable, activeQuote.currencyCode)}
                  </dd>
                </div>
              </dl>
            </>
          )}

          <Button
            onClick={handleSave}
            loading={saving}
            disabled={Boolean(validationError) || !activeQuote || loading || !isQuoteCurrent}
            className="w-full"
          >
            {user ? "Save Mortgage Analysis" : "Sign In to Save Analysis"}
          </Button>
        </Card>
      </div>

      {/* Yearly Amortization Schedule */}
      {!compact && activeQuote?.yearlySchedule && activeQuote.yearlySchedule.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline px-6 py-4">
            <div>
              <h2 className="font-display text-[20px] font-semibold text-ink">
                Amortization Schedule
              </h2>
              <p className="text-[13px] text-ink-secondary">
                Yearly principal, interest paid, and ending loan balance.
              </p>
            </div>
            {activeQuote.yearlySchedule.length > 6 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShowAllYears((prev) => !prev)}
              >
                {showAllYears
                  ? "Show First 6 Years"
                  : `Show Full ${activeQuote.yearlySchedule.length}-Year Schedule`}
              </Button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-surface-secondary text-[12px] text-ink-secondary">
                <tr>
                  <th className="px-6 py-3 font-medium">Year</th>
                  <th className="px-6 py-3 font-medium">Principal Paid</th>
                  <th className="px-6 py-3 font-medium">Interest Paid</th>
                  <th className="px-6 py-3 font-medium text-right">Ending Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline font-mono-num">
                {scheduleRows.map((row) => (
                  <tr key={row.year} className="hover:bg-surface-secondary/50">
                    <td className="px-6 py-3 text-ink">Year {row.year}</td>
                    <td className="px-6 py-3 text-status-approved">
                      {formatMoney(row.principalPaid, activeQuote.currencyCode)}
                    </td>
                    <td className="px-6 py-3 text-ink-secondary">
                      {formatMoney(row.interestPaid, activeQuote.currencyCode)}
                    </td>
                    <td className="px-6 py-3 text-right text-ink">
                      {formatMoney(row.endingBalance, activeQuote.currencyCode)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
