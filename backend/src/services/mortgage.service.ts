import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { t, type Static } from "elysia";
import {
  properties,
  savedMortgageAnalyses,
  type SavedMortgageAnalysis,
} from "../db/schema";
import {
  CurrencyCodeSchema,
  DownPaymentModeSchema,
  PercentageRateSchema,
  UuidSchema,
  numericStringSchema,
  smallintSchema,
  varcharSchema,
  type DownPaymentMode,
} from "../db/typebox";
import {
  Errors,
  PaginationQuerySchema,
  buildPaginatedResult,
  compareMoney,
  formatMinorToMoney,
  normalizePagination,
  parseMoneyToMinor,
  resolveServiceContext,
  validateSchema,
  type Actor,
  type PaginatedResult,
  type PaginationQuery,
  type ResolvedServiceContext,
  type ServiceContext,
} from "./shared";

export const MortgageQuoteInputSchema = t.Object({
  currencyCode: t.Optional(CurrencyCodeSchema),
  propertyPrice: numericStringSchema(15, 2, { positive: true }),
  downPaymentMode: t.Optional(DownPaymentModeSchema),
  downPaymentValue: numericStringSchema(15, 2),
  annualInterestRate: PercentageRateSchema,
  loanTenureYears: smallintSchema({ minimum: 1, maximum: 50 }),
  includeSchedule: t.Optional(t.Boolean()),
});
export type MortgageQuoteInput = Static<typeof MortgageQuoteInputSchema>;

export const SaveMortgageAnalysisInputSchema = t.Object({
  propertyId: t.Optional(t.Nullable(UuidSchema)),
  label: t.Optional(t.Nullable(varcharSchema(120, 0))),
  currencyCode: t.Optional(CurrencyCodeSchema),
  propertyPrice: numericStringSchema(15, 2, { positive: true }),
  downPaymentMode: t.Optional(DownPaymentModeSchema),
  downPaymentValue: numericStringSchema(15, 2),
  annualInterestRate: PercentageRateSchema,
  loanTenureYears: smallintSchema({ minimum: 1, maximum: 50 }),
});
export type SaveMortgageAnalysisInput = Static<
  typeof SaveMortgageAnalysisInputSchema
>;

export const UpdateMortgageAnalysisInputSchema = t.Object({
  label: t.Optional(t.Nullable(varcharSchema(120, 0))),
  currencyCode: t.Optional(CurrencyCodeSchema),
  propertyPrice: t.Optional(numericStringSchema(15, 2, { positive: true })),
  downPaymentMode: t.Optional(DownPaymentModeSchema),
  downPaymentValue: t.Optional(numericStringSchema(15, 2)),
  annualInterestRate: t.Optional(PercentageRateSchema),
  loanTenureYears: t.Optional(smallintSchema({ minimum: 1, maximum: 50 })),
});
export type UpdateMortgageAnalysisInput = Static<
  typeof UpdateMortgageAnalysisInputSchema
>;

export interface YearlyAmortizationRow {
  year: number;
  principalPaid: string;
  interestPaid: string;
  endingBalance: string;
}

export interface MortgageQuoteResult {
  currencyCode: string;
  propertyPrice: string;
  downPaymentMode: DownPaymentMode;
  downPaymentValue: string;
  downPaymentAmount: string;
  downPaymentPercent: string;
  loanPrincipal: string;
  ltvPercent: string;
  annualInterestRate: string;
  loanTenureYears: number;
  totalInstallments: number;
  monthlyEmi: string;
  totalPayable: string;
  totalInterest: string;
  yearlySchedule?: YearlyAmortizationRow[];
}

function roundMoney(amount: number): string {
  return (Math.round((amount + Number.EPSILON) * 100) / 100).toFixed(2);
}

function validateDownPaymentAndCompute(params: {
  propertyPrice: string;
  downPaymentMode: DownPaymentMode;
  downPaymentValue: string;
}): {
  downPaymentMinor: bigint;
  propertyPriceMinor: bigint;
  loanPrincipalMinor: bigint;
} {
  const priceMinor = parseMoneyToMinor(params.propertyPrice, "propertyPrice");
  if (priceMinor <= 0n) {
    throw Errors.validation("propertyPrice must be greater than zero");
  }

  const dpMinor = parseMoneyToMinor(
    params.downPaymentValue,
    "downPaymentValue",
  );

  if (params.downPaymentMode === "percent") {
    if (dpMinor <= 0n || dpMinor >= 10_000n) {
      throw Errors.validation(
        "Down payment percentage must be strictly between 0 and 100",
      );
    }
    const downPaymentMinor = (priceMinor * dpMinor + 5_000n) / 10_000n;
    const loanPrincipalMinor = priceMinor - downPaymentMinor;
    if (loanPrincipalMinor <= 0n) {
      throw Errors.validation("Loan principal must be greater than zero");
    }
    return {
      downPaymentMinor,
      propertyPriceMinor: priceMinor,
      loanPrincipalMinor,
    };
  }

  if (dpMinor < 0n || dpMinor >= priceMinor) {
    throw Errors.validation(
      "Down payment amount must be at least 0 and strictly less than propertyPrice",
    );
  }
  return {
    downPaymentMinor: dpMinor,
    propertyPriceMinor: priceMinor,
    loanPrincipalMinor: priceMinor - dpMinor,
  };
}

export class MortgageService {
  private readonly ctx: ResolvedServiceContext;

  constructor(ctx?: ServiceContext) {
    this.ctx = resolveServiceContext(ctx);
  }

  calculateQuote(input: MortgageQuoteInput): MortgageQuoteResult {
    const data = validateSchema(MortgageQuoteInputSchema, input);
    const currencyCode = data.currencyCode ?? "NPR";
    const downPaymentMode: DownPaymentMode = data.downPaymentMode ?? "percent";

    const { downPaymentMinor, propertyPriceMinor, loanPrincipalMinor } =
      validateDownPaymentAndCompute({
        propertyPrice: data.propertyPrice,
        downPaymentMode,
        downPaymentValue: data.downPaymentValue,
      });

    const principal = Number(loanPrincipalMinor) / 100;
    const propertyPriceNum = Number(propertyPriceMinor) / 100;
    const downPaymentNum = Number(downPaymentMinor) / 100;
    const annualRate = Number(data.annualInterestRate);
    const months = data.loanTenureYears * 12;
    const monthlyRate = annualRate / 100 / 12;

    let monthlyEmiNum: number;
    if (monthlyRate === 0) {
      monthlyEmiNum = principal / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months);
      monthlyEmiNum = (principal * monthlyRate * factor) / (factor - 1);
    }

    const totalPayableNum = monthlyEmiNum * months;
    const totalInterestNum = Math.max(0, totalPayableNum - principal);
    const downPaymentPercent = (downPaymentNum / propertyPriceNum) * 100;
    const ltvPercent = (principal / propertyPriceNum) * 100;

    let yearlySchedule: YearlyAmortizationRow[] | undefined;
    if (data.includeSchedule) {
      yearlySchedule = [];
      let balance = principal;
      for (let y = 1; y <= data.loanTenureYears; y++) {
        let yearlyPrincipal = 0;
        let yearlyInterest = 0;
        for (let m = 0; m < 12; m++) {
          const interest = balance * monthlyRate;
          let principalPart = monthlyEmiNum - interest;
          if (principalPart > balance) {
            principalPart = balance;
          }
          balance = Math.max(0, balance - principalPart);
          yearlyInterest += interest;
          yearlyPrincipal += principalPart;
        }
        yearlySchedule.push({
          year: y,
          principalPaid: roundMoney(yearlyPrincipal),
          interestPaid: roundMoney(yearlyInterest),
          endingBalance: roundMoney(balance),
        });
      }
    }

    return {
      currencyCode,
      propertyPrice: formatMinorToMoney(propertyPriceMinor),
      downPaymentMode,
      downPaymentValue: formatMinorToMoney(
        parseMoneyToMinor(data.downPaymentValue, "downPaymentValue"),
      ),
      downPaymentAmount: formatMinorToMoney(downPaymentMinor),
      downPaymentPercent: downPaymentPercent.toFixed(2),
      loanPrincipal: formatMinorToMoney(loanPrincipalMinor),
      ltvPercent: ltvPercent.toFixed(2),
      annualInterestRate: Number(annualRate).toFixed(2),
      loanTenureYears: data.loanTenureYears,
      totalInstallments: months,
      monthlyEmi: roundMoney(monthlyEmiNum),
      totalPayable: roundMoney(totalPayableNum),
      totalInterest: roundMoney(totalInterestNum),
      ...(yearlySchedule ? { yearlySchedule } : {}),
    };
  }

  async saveAnalysis(
    actor: Actor,
    input: SaveMortgageAnalysisInput,
  ): Promise<{ analysis: SavedMortgageAnalysis; quote: MortgageQuoteResult }> {
    const data = validateSchema(SaveMortgageAnalysisInputSchema, input);
    const downPaymentMode: DownPaymentMode = data.downPaymentMode ?? "percent";

    if (data.propertyId) {
      const [prop] = await this.ctx.db
        .select({
          id: properties.id,
          sellerId: properties.sellerId,
          moderationStatus: properties.moderationStatus,
        })
        .from(properties)
        .where(
          and(eq(properties.id, data.propertyId), isNull(properties.deletedAt)),
        )
        .limit(1);

      if (
        !prop ||
        (prop.moderationStatus !== "approved" &&
          actor.role !== "admin" &&
          prop.sellerId !== actor.id)
      ) {
        throw Errors.notFound("Referenced property listing not found");
      }
    }

    const quote = this.calculateQuote({
      currencyCode: data.currencyCode,
      propertyPrice: data.propertyPrice,
      downPaymentMode,
      downPaymentValue: data.downPaymentValue,
      annualInterestRate: data.annualInterestRate,
      loanTenureYears: data.loanTenureYears,
    });

    const now = this.ctx.clock();
    const [analysis] = await this.ctx.db
      .insert(savedMortgageAnalyses)
      .values({
        buyerId: actor.id,
        propertyId: data.propertyId ?? null,
        label: data.label?.trim() || null,
        currencyCode: quote.currencyCode,
        propertyPrice: quote.propertyPrice,
        downPaymentMode,
        downPaymentValue: quote.downPaymentValue,
        annualInterestRate: quote.annualInterestRate,
        loanTenureYears: data.loanTenureYears,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    if (!analysis) {
      throw new Error("Failed to save mortgage analysis");
    }

    return { analysis, quote };
  }

  async listMine(
    actor: Actor,
    pagination?: PaginationQuery,
  ): Promise<
    PaginatedResult<{
      analysis: SavedMortgageAnalysis;
      quote: MortgageQuoteResult;
    }>
  > {
    const parsed = validateSchema(PaginationQuerySchema, pagination ?? {});
    const { page, pageSize, offset } = normalizePagination(parsed);

    const [countRow] = await this.ctx.db
      .select({ count: sql<number>`count(*)::int` })
      .from(savedMortgageAnalyses)
      .where(eq(savedMortgageAnalyses.buyerId, actor.id));

    const total = countRow?.count ?? 0;
    if (total === 0) {
      return buildPaginatedResult([], 0, page, pageSize);
    }

    const rows = await this.ctx.db
      .select()
      .from(savedMortgageAnalyses)
      .where(eq(savedMortgageAnalyses.buyerId, actor.id))
      .orderBy(desc(savedMortgageAnalyses.createdAt))
      .limit(pageSize)
      .offset(offset);

    const items = rows.map((analysis) => ({
      analysis,
      quote: this.calculateQuote({
        currencyCode: analysis.currencyCode,
        propertyPrice: analysis.propertyPrice,
        downPaymentMode: analysis.downPaymentMode,
        downPaymentValue: analysis.downPaymentValue,
        annualInterestRate: analysis.annualInterestRate,
        loanTenureYears: analysis.loanTenureYears,
      }),
    }));

    return buildPaginatedResult(items, total, page, pageSize);
  }

  async getById(
    actor: Actor,
    id: string,
  ): Promise<{ analysis: SavedMortgageAnalysis; quote: MortgageQuoteResult }> {
    validateSchema(UuidSchema, id);
    const [analysis] = await this.ctx.db
      .select()
      .from(savedMortgageAnalyses)
      .where(eq(savedMortgageAnalyses.id, id))
      .limit(1);

    if (!analysis) {
      throw Errors.notFound("Saved mortgage analysis not found");
    }
    if (actor.role !== "admin" && analysis.buyerId !== actor.id) {
      throw Errors.forbidden("You do not have access to this mortgage analysis");
    }

    return {
      analysis,
      quote: this.calculateQuote({
        currencyCode: analysis.currencyCode,
        propertyPrice: analysis.propertyPrice,
        downPaymentMode: analysis.downPaymentMode,
        downPaymentValue: analysis.downPaymentValue,
        annualInterestRate: analysis.annualInterestRate,
        loanTenureYears: analysis.loanTenureYears,
      }),
    };
  }

  async update(
    actor: Actor,
    id: string,
    input: UpdateMortgageAnalysisInput,
  ): Promise<{ analysis: SavedMortgageAnalysis; quote: MortgageQuoteResult }> {
    validateSchema(UuidSchema, id);
    const patch = validateSchema(UpdateMortgageAnalysisInputSchema, input);

    const [existing] = await this.ctx.db
      .select()
      .from(savedMortgageAnalyses)
      .where(eq(savedMortgageAnalyses.id, id))
      .limit(1);

    if (!existing) {
      throw Errors.notFound("Saved mortgage analysis not found");
    }
    if (actor.role !== "admin" && existing.buyerId !== actor.id) {
      throw Errors.forbidden("You do not have permission to update this mortgage analysis");
    }

    const nextCurrency = patch.currencyCode ?? existing.currencyCode;
    const nextPrice = patch.propertyPrice ?? existing.propertyPrice;
    const nextMode = patch.downPaymentMode ?? existing.downPaymentMode;
    const nextDpValue = patch.downPaymentValue ?? existing.downPaymentValue;
    const nextRate = patch.annualInterestRate ?? existing.annualInterestRate;
    const nextTenure = patch.loanTenureYears ?? existing.loanTenureYears;

    if (compareMoney(nextPrice, "0.00") <= 0) {
      throw Errors.validation("propertyPrice must be greater than zero");
    }

    const quote = this.calculateQuote({
      currencyCode: nextCurrency,
      propertyPrice: nextPrice,
      downPaymentMode: nextMode,
      downPaymentValue: nextDpValue,
      annualInterestRate: nextRate,
      loanTenureYears: nextTenure,
    });

    const [updated] = await this.ctx.db
      .update(savedMortgageAnalyses)
      .set({
        label:
          patch.label !== undefined
            ? patch.label?.trim() || null
            : existing.label,
        currencyCode: quote.currencyCode,
        propertyPrice: quote.propertyPrice,
        downPaymentMode: nextMode,
        downPaymentValue: quote.downPaymentValue,
        annualInterestRate: quote.annualInterestRate,
        loanTenureYears: nextTenure,
        updatedAt: this.ctx.clock(),
      })
      .where(eq(savedMortgageAnalyses.id, id))
      .returning();

    if (!updated) {
      throw Errors.notFound("Saved mortgage analysis not found");
    }

    return { analysis: updated, quote };
  }

  async remove(actor: Actor, id: string): Promise<{ deleted: true }> {
    validateSchema(UuidSchema, id);
    const [existing] = await this.ctx.db
      .select({ id: savedMortgageAnalyses.id, buyerId: savedMortgageAnalyses.buyerId })
      .from(savedMortgageAnalyses)
      .where(eq(savedMortgageAnalyses.id, id))
      .limit(1);

    if (!existing) {
      throw Errors.notFound("Saved mortgage analysis not found");
    }
    if (actor.role !== "admin" && existing.buyerId !== actor.id) {
      throw Errors.forbidden("You do not have permission to delete this mortgage analysis");
    }

    await this.ctx.db
      .delete(savedMortgageAnalyses)
      .where(eq(savedMortgageAnalyses.id, id));

    return { deleted: true };
  }
}

export function createMortgageService(ctx?: ServiceContext): MortgageService {
  return new MortgageService(ctx);
}
