"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

/** Recherche d'une personnalité dans les annonces (mise à jour de l'URL à la frappe). */
export function MarketSearch({ initial, sort }: { initial: string; sort: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);

  useEffect(() => {
    if (value === initial) return;
    const t = setTimeout(() => {
      const p = new URLSearchParams();
      if (value.trim()) p.set("q", value.trim());
      if (sort !== "recentes") p.set("tri", sort);
      const s = p.toString();
      router.replace(s ? `/marche?${s}` : "/marche", { scroll: false });
    }, 350);
    return () => clearTimeout(t);
  }, [value, initial, sort, router]);

  return (
    <label className="flex h-12 items-center gap-2.5 rounded-[14px] border-[1.5px] border-bordure bg-white px-4 focus-within:border-tampon-500">
      <Search className="size-5 shrink-0 text-encre-600" />
      <span className="sr-only">Rechercher une personnalité</span>
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Rechercher une personnalité"
        maxLength={60}
        className="min-w-0 flex-1 bg-transparent text-corps-l text-encre-900 outline-none placeholder:text-encre-400 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button type="button" onClick={() => setValue("")} aria-label="Effacer la recherche" className="text-encre-600">
          <X className="size-5" />
        </button>
      )}
    </label>
  );
}
