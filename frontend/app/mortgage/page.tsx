"use client";

import { useCallback, useEffect, useState } from "react";
import { mortgageApi } from "@/lib/api/endpoints";
import { formatDate, formatMoney } from "@/lib/format";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import type { SavedMortgageWithQuote } from "@/lib/types";
import { PublicShell } from "@/components/layout/PublicShell";
import { MortgageCalculatorWidget } from "@/components/features/MortgageCalculatorWidget";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Feedback";
import { IconTrash } from "@/components/ui/Icons";

export default function MortgagePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [saved, setSaved] = useState<SavedMortgageWithQuote[]>([]);

  const loadSaved = useCallback(async () => {
    if (!user) return;
    try {
      const res = await mortgageApi.listMine({ pageSize: 10 });
      setSaved(res.items);
    } catch {
      setSaved([]);
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    mortgageApi
      .listMine({ pageSize: 10 })
      .then((res) => {
        if (active) setSaved(res.items);
      })
      .catch(() => {
        if (active) setSaved([]);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleDelete = async (id: string) => {
    try {
      await mortgageApi.remove(id);
      setSaved((prev) => prev.filter((item) => item.analysis.id !== id));
      toast.success("Saved analysis removed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not delete.");
    }
  };

  return (
    <PublicShell>
      <div className="mx-auto max-w-[1360px] px-5 py-10 lg:px-12 lg:py-14">
        <header className="mb-8 max-w-2xl">
          <h1 className="font-display text-[32px] font-bold tracking-tight text-ink sm:text-[40px]">
            Property Mortgage &amp; Rate Analyzer
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-secondary">
            Calculate monthly EMI, down payment ratio, and full amortization
            schedules using exact server-side arithmetic before reserving a
            listing.
          </p>
        </header>

        <MortgageCalculatorWidget onSaved={() => void loadSaved()} />

        {user && saved.length > 0 && (
          <section className="mt-12">
            <h2 className="mb-4 font-display text-[22px] font-semibold text-ink">
              Your Saved Analyses
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {saved.map(({ analysis, quote }) => (
                <Card key={analysis.id} className="flex flex-col justify-between gap-3 p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-[16px] font-semibold text-ink">
                        {analysis.label || "Untitled Analysis"}
                      </h3>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Delete saved analysis"
                        onClick={() => void handleDelete(analysis.id)}
                      >
                        <IconTrash className="h-4 w-4 text-status-rejected" />
                      </Button>
                    </div>
                    <p className="mt-1 font-mono-num text-[22px] font-semibold text-primary">
                      {formatMoney(quote.monthlyEmi, quote.currencyCode)}
                      <span className="text-[12px] font-normal text-ink-secondary">
                        {" "}
                        / mo
                      </span>
                    </p>
                    <p className="mt-2 text-[12px] text-ink-secondary">
                      Price: {formatMoney(analysis.propertyPrice, analysis.currencyCode)} ·{" "}
                      {analysis.annualInterestRate}% · {analysis.loanTenureYears} yrs
                    </p>
                  </div>
                  <p className="border-t border-outline pt-2 font-mono-num text-[11px] text-ink-secondary">
                    Saved {formatDate(analysis.createdAt)}
                  </p>
                </Card>
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicShell>
  );
}
