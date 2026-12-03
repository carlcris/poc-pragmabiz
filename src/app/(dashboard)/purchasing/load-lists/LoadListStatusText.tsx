import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { LoadListStatus } from "@/types/load-list";
import { LOAD_LIST_STATUS_PRESENTATION } from "./load-list-status-presentation";

type LoadListStatusTextProps = {
  status: LoadListStatus;
  className?: string;
};

export function LoadListStatusText({ status, className }: LoadListStatusTextProps) {
  const t = useTranslations("loadListsPage");
  const presentation = LOAD_LIST_STATUS_PRESENTATION[status];

  return (
    <span className={cn("whitespace-nowrap font-medium", presentation.textClassName, className)}>
      {t(presentation.labelKey)}
    </span>
  );
}
