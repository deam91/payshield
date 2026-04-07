"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandGroup,
  CommandItem,
  CommandEmpty,
} from "@/components/ui/command";
import {
  ReceiptPercentIcon,
  UserGroupIcon,
  DocumentTextIcon,
  RectangleGroupIcon,
  ClipboardDocumentCheckIcon,
  CreditCardIcon,
} from "@heroicons/react/24/outline";

interface SearchResult {
  category: string;
  id: string;
  title: string;
  subtitle: string | null;
  href: string;
}

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Invoices: ReceiptPercentIcon,
  Clients: UserGroupIcon,
  Contracts: DocumentTextIcon,
  Projects: RectangleGroupIcon,
  Tasks: ClipboardDocumentCheckIcon,
  Expenses: CreditCardIcon,
};

export function CommandSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const search = useCallback((value: string) => {
    setQuery(value);
    clearTimeout(timerRef.current);

    if (value.trim().length < 2) {
      setResults([]);
      return;
    }

    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(value.trim())}`);
        if (res.ok) {
          const data = await res.json();
          setResults(data);
        }
      } finally {
        setLoading(false);
      }
    }, 300);
  }, []);

  function handleSelect(href: string) {
    setOpen(false);
    setQuery("");
    setResults([]);
    router.push(href);
  }

  // Group results by category
  const grouped = results.reduce<Record<string, SearchResult[]>>((acc, r) => {
    (acc[r.category] ??= []).push(r);
    return acc;
  }, {});

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="group flex w-full items-stretch overflow-hidden rounded-md border border-border/60 bg-background/40 transition-colors hover:border-primary/40 focus:border-primary/60 focus:outline-none"
      >
        <span className="flex items-center pl-2.5 font-[family-name:var(--font-tech-mono)] text-sm text-primary/70 select-none">
          ›
        </span>
        <span className="flex-1 px-2 py-1.5 text-left font-[family-name:var(--font-tech-mono)] text-[11px] uppercase tracking-widest text-muted-foreground/70 group-hover:text-muted-foreground">
          search.ledger
        </span>
        <span className="flex items-center border-l border-border/50 bg-background/50 px-2 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
          ⌘K
        </span>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search invoices, clients, contracts..."
          value={query}
          onValueChange={search}
        />
        <CommandList>
          <CommandEmpty>
            {loading
              ? "Searching..."
              : query.length < 2
                ? "Type to search..."
                : "No results found."}
          </CommandEmpty>
          {Object.entries(grouped).map(([category, items]) => {
            const Icon = CATEGORY_ICONS[category] ?? ReceiptPercentIcon;
            return (
              <CommandGroup key={category} heading={category}>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={`${item.title} ${item.subtitle ?? ""}`}
                    onSelect={() => handleSelect(item.href)}
                  >
                    <Icon className="size-4 shrink-0 text-muted-foreground" />
                    <span className="truncate">{item.title}</span>
                    {item.subtitle && (
                      <span className="ml-auto truncate text-xs text-muted-foreground">
                        {item.subtitle}
                      </span>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            );
          })}
        </CommandList>
      </CommandDialog>
    </>
  );
}
