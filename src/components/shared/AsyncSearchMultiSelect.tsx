"use client";

import { useId, useMemo, useRef } from "react";
import type { InfiniteData, UseInfiniteQueryResult } from "@tanstack/react-query";
import { ChevronDown, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
const LOAD_MORE_SCROLL_THRESHOLD_PX = 48;

type OptionsQuery<Option> = Pick<
  UseInfiniteQueryResult<InfiniteData<{ data: Option[] }>>,
  | "data"
  | "fetchNextPage"
  | "hasNextPage"
  | "isError"
  | "isFetching"
  | "isFetchingNextPage"
  | "isFetchNextPageError"
  | "isPending"
  | "refetch"
>;

type AsyncSearchMultiSelectProps<Option> = {
  value: Option[];
  onValueChange: (options: Option[]) => void;
  getOptionLabel: (option: Option) => { name: string; detail: string };
  query: OptionsQuery<Option>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  disabled: boolean;
  search: string;
  onSearchChange: (search: string) => void;
  isSearchSettling: boolean;
  searchMaxLength: number;
  selectionLimit: number;
  labels: {
    field: string;
    summary: string;
    search: string;
    loading: string;
    empty: string;
    error: string;
    retry: string;
    limit: string;
    clear: string;
  };
};

export function AsyncSearchMultiSelect<Option extends { id: string }>({
  value,
  onValueChange,
  getOptionLabel,
  query,
  open,
  onOpenChange,
  disabled,
  search,
  onSearchChange,
  isSearchSettling,
  searchMaxLength,
  selectionLimit,
  labels,
}: AsyncSearchMultiSelectProps<Option>) {
  const common = useTranslations("common");
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const trimmedSearch = search.trim();
  const optionsById = useMemo(() => {
    const options = new Map<string, Option>();
    if (!isSearchSettling) {
      for (const page of query.data?.pages ?? []) {
        for (const option of page.data) options.set(option.id, option);
      }
    }
    return options;
  }, [isSearchSettling, query.data?.pages]);
  const selectedIds = new Set(value.map(({ id }) => id));
  const fetchedOptions = Array.from(optionsById.values());
  const displayedOptions =
    trimmedSearch.length > 0
      ? fetchedOptions
      : [
          ...value.map((option) => optionsById.get(option.id) ?? option),
          ...fetchedOptions.filter(({ id }) => !selectedIds.has(id)),
        ];
  const isLoading = isSearchSettling || (query.isPending && !query.isError);
  const hasCatalogError = !isLoading && query.isError && !query.isFetchNextPageError;
  const hasMore = !isSearchSettling && query.hasNextPage;
  const canLoadMore = hasMore && !query.isFetching && !hasCatalogError;
  const atLimit = value.length >= selectionLimit;
  const loadMore = () => {
    if (canLoadMore) void query.fetchNextPage({ cancelRefetch: false });
  };

  return (
    <div className="space-y-2">
      <label id={`${id}-label`} htmlFor={id} className="text-sm font-medium">
        {labels.field}
      </label>
      <Popover
        modal
        open={open}
        onOpenChange={(nextOpen) => {
          onOpenChange(nextOpen);
          if (!nextOpen) onSearchChange("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-labelledby={`${id}-label ${id}-value`}
            className="w-full justify-between"
          >
            <span id={`${id}-value`} className="truncate">
              {labels.summary}
            </span>
            <ChevronDown className="opacity-60" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={labels.field}
          className="flex flex-col gap-2 overflow-hidden p-2"
          // A preset cannot account for the available space around the trigger on short screens.
          style={{ maxHeight: "var(--radix-popover-content-available-height)" }}
          onOpenAutoFocus={(event) => {
            if (window.matchMedia("(pointer: coarse)").matches) event.preventDefault();
          }}
        >
          <Input
            type="search"
            aria-label={labels.search}
            placeholder={labels.search}
            value={search}
            maxLength={searchMaxLength}
            className="shrink-0"
            onChange={(event) => {
              const nextSearch = event.target.value;
              if (nextSearch.trim() !== trimmedSearch && listRef.current) {
                listRef.current.scrollTop = 0;
              }
              onSearchChange(nextSearch);
            }}
          />
          <div
            ref={listRef}
            className="max-h-60 min-h-0 overflow-y-auto overscroll-contain"
            onScroll={({ currentTarget: list }) => {
              if (query.isFetchNextPageError || list.scrollTop === 0) return;
              const distanceToEnd = list.scrollHeight - list.scrollTop - list.clientHeight;
              if (distanceToEnd <= LOAD_MORE_SCROLL_THRESHOLD_PX) loadMore();
            }}
          >
            {displayedOptions.map((option) => {
              const checked = selectedIds.has(option.id);
              const { name, detail } = getOptionLabel(option);

              return (
                <label
                  key={option.id}
                  className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                  title={`${name}\n${detail}`}
                >
                  <Checkbox
                    checked={checked}
                    disabled={atLimit && !checked}
                    onCheckedChange={(nextChecked) => {
                      if (nextChecked === true && !checked && !atLimit) {
                        onValueChange([...value, option]);
                      } else if (nextChecked === false && checked) {
                        onValueChange(value.filter(({ id }) => id !== option.id));
                      }
                    }}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{name}</span>
                    <span className="truncate text-xs text-muted-foreground">{detail}</span>
                  </span>
                </label>
              );
            })}
            {isLoading && (
              <p className="px-2 py-1 text-sm text-muted-foreground" role="status">
                {labels.loading}
              </p>
            )}
            {hasCatalogError && (
              <div className="space-y-1 px-2 py-1">
                <p className="text-sm text-destructive" role="status">
                  {labels.error}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  disabled={query.isFetching}
                  onClick={() => void query.refetch()}
                >
                  {labels.retry}
                </Button>
              </div>
            )}
            {!isLoading && !query.isError && optionsById.size === 0 && (
              <p className="px-2 py-1 text-sm text-muted-foreground" role="status">
                {labels.empty}
              </p>
            )}
            {hasMore && (
              <div className="border-t p-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full text-xs font-normal text-muted-foreground"
                  disabled={!canLoadMore}
                  onClick={loadMore}
                >
                  {query.isFetchingNextPage ? (
                    <>
                      <Loader2 className="animate-spin" aria-hidden="true" />
                      {labels.loading}
                    </>
                  ) : query.isFetchNextPageError ? (
                    labels.retry
                  ) : (
                    common("loadMore")
                  )}
                </Button>
              </div>
            )}
          </div>
          {atLimit && (
            <p className="shrink-0 px-2 text-xs text-muted-foreground" role="status">
              {labels.limit}
            </p>
          )}
          {value.length > 0 && (
            <div className="shrink-0 border-t pt-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => onValueChange([])}>
                {labels.clear}
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}
