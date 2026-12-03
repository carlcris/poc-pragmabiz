import type { LoadList } from "@/types/load-list";

export const formatLoadListCurrency = (amount: number, currencyCode: string, locale: string) => {
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode,
      currencyDisplay: "narrowSymbol",
    }).format(amount);
  } catch {
    return `${currencyCode} ${amount.toLocaleString(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
};

/** Container and seal on one line, or the given label when neither was recorded. */
export const formatLoadListContainerSeal = (
  loadList: Pick<LoadList, "containerNumber" | "sealNumber">,
  noContainerLabel: string
) => {
  const parts = [loadList.containerNumber, loadList.sealNumber].filter(Boolean);
  return parts.length > 0 ? parts.join(" · ") : noContainerLabel;
};
