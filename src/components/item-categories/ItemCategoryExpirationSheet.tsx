"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { CalendarDays, X } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useUpdateItemCategoryExpiration } from "@/hooks/useItemCategories";
import { getApiErrorCode } from "@/lib/api";
import {
  ITEM_CATEGORY_EXPIRATION_ERROR_CODES,
  ITEM_CATEGORY_EXPIRATION_LIMITS,
  itemCategoryExpirationSchema,
} from "@/lib/item-category-expiration";
import {
  MONTHS_PER_YEAR,
  splitCategoryExpirationDuration,
} from "@/lib/item-category-expiration-duration";
import {
  CATEGORY_EXPIRATION_PREVIEW_FORMAT,
  getCategoryExpirationPreview,
  getPreviewReceivedDate,
} from "@/lib/item-category-expiration-preview";
import { cn } from "@/lib/utils";
import type {
  ItemCategoryExpirationSettings,
  ItemCategoryWithExpiration,
} from "@/types/item-category";

type ItemCategoryExpirationSheetProps = {
  category: ItemCategoryWithExpiration;
  /** Called once the sheet has slid out, so the parent can unmount it and restore focus. */
  onClose: () => void;
};

type ExpirationRule = "none" | "calendar" | "days";
type DurationField = "years" | "months" | "days";
type DurationDraft = Record<DurationField, string>;
type DurationErrors = Partial<Record<DurationField | "calendarTotal", true>>;

const MAX_CALENDAR_MONTHS = MONTHS_PER_YEAR - 1;
const EXPIRATION_RULES: readonly ExpirationRule[] = ["none", "calendar", "days"];

const parseWholeDuration = (value: string) =>
  value === "" ? 0 : /^\d+$/.test(value) ? Number(value) : Number.NaN;

const isWholeWithin = (value: number, min: number, max: number) =>
  Number.isInteger(value) && value >= min && value <= max;

/** Validates the draft for the chosen rule; `settings` is the API payload when valid. */
function validateExpirationDraft(
  rule: ExpirationRule,
  draft: DurationDraft
): { settings: ItemCategoryExpirationSettings | null; errors: DurationErrors } {
  const errors: DurationErrors = {};
  let candidate: unknown = { expirationDuration: null, expirationUnit: null };

  if (rule === "calendar") {
    const years = parseWholeDuration(draft.years);
    const months = parseWholeDuration(draft.months);
    if (!isWholeWithin(years, 0, ITEM_CATEGORY_EXPIRATION_LIMITS.years)) errors.years = true;
    if (!isWholeWithin(months, 0, MAX_CALENDAR_MONTHS)) errors.months = true;
    const total = years * MONTHS_PER_YEAR + months;
    if (
      !errors.years &&
      !errors.months &&
      !isWholeWithin(total, 1, ITEM_CATEGORY_EXPIRATION_LIMITS.months)
    ) {
      errors.calendarTotal = true;
    }
    candidate = { expirationDuration: total, expirationUnit: "months" };
  } else if (rule === "days") {
    const days = parseWholeDuration(draft.days);
    if (!isWholeWithin(days, 1, ITEM_CATEGORY_EXPIRATION_LIMITS.days)) errors.days = true;
    candidate = { expirationDuration: days, expirationUnit: "days" };
  }

  const parsed = itemCategoryExpirationSchema.safeParse(candidate);
  return {
    settings: Object.keys(errors).length === 0 && parsed.success ? parsed.data : null,
    errors,
  };
}

function initialDraft({
  expirationDuration: amount,
  expirationUnit: unit,
}: ItemCategoryWithExpiration) {
  if (amount === null || unit === null) return { years: "", months: "", days: "" };
  if (unit === "days") return { years: "", months: "", days: String(amount) };
  const { years, months } = splitCategoryExpirationDuration(amount, unit);
  return { years: String(years), months: String(months), days: "" };
}

export function ItemCategoryExpirationSheet({
  category,
  onClose,
}: ItemCategoryExpirationSheetProps) {
  const t = useTranslations("itemCategoriesPage");
  const common = useTranslations("common");
  const format = useFormatter();
  const id = useId();
  const [rule, setRule] = useState<ExpirationRule>(
    category.expirationUnit === null
      ? "none"
      : category.expirationUnit === "days"
        ? "days"
        : "calendar"
  );
  const [draft, setDraft] = useState<DurationDraft>(() => initialDraft(category));
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [receivedDate] = useState(getPreviewReceivedDate);
  // Closing flips this first so the panel can slide out; onClose runs once it has unmounted.
  const [open, setOpen] = useState(true);
  const fieldRefs = useRef<Partial<Record<DurationField, HTMLInputElement | null>>>({});
  const { mutateAsync, isPending } = useUpdateItemCategoryExpiration(category.id);

  const { settings, errors } = validateExpirationDraft(rule, draft);
  const preview = settings ? getCategoryExpirationPreview(settings, receivedDate) : null;
  // A typed value is checked as soon as it is entered; blanks wait for a save attempt.
  const showsError = (field: DurationField) =>
    Boolean(errors[field]) && (hasSubmitted || draft[field] !== "");
  const showsCalendarTotalError =
    Boolean(errors.calendarTotal) && (hasSubmitted || (draft.years !== "" && draft.months !== ""));

  function updateDraft(field: DurationField, value: string) {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;
    setFormError(null);
    if (!settings) {
      setHasSubmitted(true);
      const firstInvalid = (["years", "months", "days"] as const).find((field) => errors[field]);
      fieldRefs.current[firstInvalid ?? (rule === "days" ? "days" : "years")]?.focus();
      return;
    }

    try {
      await mutateAsync(settings);
      toast.success(t("saveSuccess"));
      setOpen(false);
    } catch (error) {
      switch (getApiErrorCode(error, ITEM_CATEGORY_EXPIRATION_ERROR_CODES)) {
        case "CATEGORY_EXPIRATION_INVALID":
          setFormError(t("invalidSettings"));
          break;
        case "CATEGORY_EXPIRATION_NOT_FOUND":
          setFormError(t("categoryUnavailable"));
          break;
        case "CATEGORY_EXPIRATION_FORBIDDEN":
          setFormError(t("editForbidden"));
          break;
        case "CATEGORY_EXPIRATION_UNAUTHORIZED":
          setFormError(t("signInRequired"));
          break;
        default:
          setFormError(t("saveError"));
      }
    }
  }

  function renderDurationField(field: DurationField, label: string, hint: string, error: string) {
    const invalid = showsError(field);
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${id}-${field}`}>{label}</Label>
        <Input
          ref={(element) => {
            fieldRefs.current[field] = element;
          }}
          id={`${id}-${field}`}
          name={field}
          inputMode="numeric"
          autoComplete="off"
          value={draft[field]}
          disabled={isPending}
          aria-invalid={invalid}
          aria-describedby={`${id}-${field}-hint`}
          className={cn(
            "tabular-nums max-md:h-11",
            invalid && "border-destructive focus-visible:ring-destructive"
          )}
          onInput={(event) => {
            // The shared numeric input defers onChange for unfinished edits, including a clear.
            const value = event.currentTarget.value;
            if (!value || value === "-" || value.endsWith(".")) updateDraft(field, value);
          }}
          onChange={(event) => updateDraft(field, event.target.value)}
        />
        <p
          id={`${id}-${field}-hint`}
          className={cn("text-xs", invalid ? "text-destructive" : "text-muted-foreground")}
        >
          {invalid ? error : hint}
        </p>
      </div>
    );
  }

  const ruleOptions: Record<ExpirationRule, { title: string; description: string }> = {
    none: { title: t("noAutomaticExpiration"), description: t("noAutomaticExpirationDescription") },
    calendar: { title: t("yearsAndMonths"), description: t("yearsAndMonthsDescription") },
    days: {
      title: t("days"),
      description: t("daysDescription", { max: ITEM_CATEGORY_EXPIRATION_LIMITS.days }),
    },
  };

  return (
    <Sheet open={open} onOpenChange={(nextOpen) => !nextOpen && !isPending && setOpen(false)}>
      <SheetContent
        aria-describedby={category.description ? `${id}-description` : undefined}
        // Radix fires this after the slide-out finishes and the panel unmounts. The parent
        // decides where focus goes, so skip Radix's own focus return.
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          onClose();
        }}
      >
        <form
          noValidate
          onSubmit={handleSubmit}
          aria-busy={isPending}
          className="flex min-h-0 flex-1 flex-col"
        >
          <SheetHeader>
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col gap-1">
                <SheetTitle className="flex flex-wrap items-baseline gap-x-2 break-words">
                  {category.name}
                  <span className="text-xs font-normal tracking-wide text-muted-foreground">
                    {category.code}
                  </span>
                </SheetTitle>
                {category.description ? (
                  <SheetDescription id={`${id}-description`}>
                    {category.description}
                  </SheetDescription>
                ) : null}
              </div>
              <SheetClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="-mr-2 -mt-1 shrink-0 max-md:h-11 max-md:w-11"
                  disabled={isPending}
                  aria-label={common("close")}
                >
                  <X className="h-4 w-4" aria-hidden />
                </Button>
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
            <div className="flex flex-col gap-2">
              <p id={`${id}-rule`} className="text-sm font-medium">
                {t("expirationRule")}
              </p>
              <RadioGroup
                value={rule}
                disabled={isPending}
                aria-labelledby={`${id}-rule`}
                onValueChange={(value) => {
                  const nextRule = EXPIRATION_RULES.find((option) => option === value);
                  if (nextRule) {
                    setRule(nextRule);
                    setHasSubmitted(false);
                    setFormError(null);
                  }
                }}
              >
                {EXPIRATION_RULES.map((option) => (
                  <Label
                    key={option}
                    htmlFor={`${id}-rule-${option}`}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border p-3 font-normal transition-colors hover:bg-muted/60",
                      rule === option &&
                        "border-primary bg-primary/5 ring-1 ring-primary hover:bg-primary/5"
                    )}
                  >
                    <RadioGroupItem id={`${id}-rule-${option}`} value={option} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5">
                      <span className="text-sm font-medium">{ruleOptions[option].title}</span>
                      <span className="text-sm text-muted-foreground">
                        {ruleOptions[option].description}
                      </span>
                    </span>
                  </Label>
                ))}
              </RadioGroup>
            </div>

            {rule === "calendar" ? (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-2 gap-3">
                  {renderDurationField(
                    "years",
                    t("years"),
                    t("durationRangeHint", { min: 0, max: ITEM_CATEGORY_EXPIRATION_LIMITS.years }),
                    t("yearsInvalid", { max: ITEM_CATEGORY_EXPIRATION_LIMITS.years })
                  )}
                  {renderDurationField(
                    "months",
                    t("months"),
                    t("durationRangeHint", { min: 0, max: MAX_CALENDAR_MONTHS }),
                    t("monthsInvalid", { max: MAX_CALENDAR_MONTHS })
                  )}
                </div>
                {showsCalendarTotalError ? (
                  <p className="text-sm text-destructive">
                    {t("calendarTotalInvalid", { maxYears: ITEM_CATEGORY_EXPIRATION_LIMITS.years })}
                  </p>
                ) : null}
              </div>
            ) : null}
            {rule === "days"
              ? renderDurationField(
                  "days",
                  t("days"),
                  t("durationRangeHint", { min: 1, max: ITEM_CATEGORY_EXPIRATION_LIMITS.days }),
                  t("invalidDaysDuration", { max: ITEM_CATEGORY_EXPIRATION_LIMITS.days })
                )
              : null}

            <div
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-lg bg-muted px-4 py-3 text-sm"
            >
              <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden />
              <span>
                {rule === "none"
                  ? t("previewNoExpiration")
                  : preview
                    ? t.rich("previewExpiresOn", {
                        date: format.dateTime(preview, CATEGORY_EXPIRATION_PREVIEW_FORMAT),
                        strong: (chunks) => (
                          <strong className="font-semibold tabular-nums">{chunks}</strong>
                        ),
                      })
                    : t("previewUnavailable")}
              </span>
            </div>

            {formError ? (
              <Alert variant="destructive">
                <AlertDescription>{formError}</AlertDescription>
              </Alert>
            ) : null}

            <details className="group border-t pt-4 text-sm">
              <summary className="cursor-pointer font-medium marker:text-muted-foreground">
                {t("howRuleApplies")}
              </summary>
              <ul className="mt-3 flex list-disc flex-col gap-2 pl-5 text-muted-foreground">
                <li>{t("ruleNewBatchesOnly")}</li>
                <li>{t("ruleSupplierReceivingDate")}</li>
                <li>{t("ruleMovesKeepSourceDate")}</li>
              </ul>
            </details>
          </div>

          <SheetFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              {common("cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? t("saving") : common("save")}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
