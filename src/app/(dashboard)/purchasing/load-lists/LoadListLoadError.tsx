import { useTranslations } from "next-intl";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

type LoadListLoadErrorProps = {
  isRetrying: boolean;
  onRetry: () => void;
};

export function LoadListLoadError({ isRetrying, onRetry }: LoadListLoadErrorProps) {
  const t = useTranslations("loadListsPage");

  return (
    <div role="alert" className="flex flex-col items-center gap-3 px-6 py-10 text-center">
      <p className="text-sm text-destructive">{t("loadError")}</p>
      <Button type="button" variant="outline" onClick={onRetry} disabled={isRetrying}>
        <RotateCw
          aria-hidden="true"
          className={isRetrying ? "mr-2 h-4 w-4 animate-spin" : "mr-2 h-4 w-4"}
        />
        {t("retry")}
      </Button>
    </div>
  );
}
