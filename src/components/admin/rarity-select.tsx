"use client";

import type { Rarity } from "@/generated/prisma/enums";
import { setPersonalityRarity } from "@/lib/admin/actions";
import { rarityOptions } from "@/components/admin/labels";

/** Change la rareté d'une carte directement depuis la liste. */
export function RaritySelect({ id, value }: { id: string; value: Rarity }) {
  return (
    <form action={setPersonalityRarity}>
      <input type="hidden" name="id" value={id} />
      <select
        name="rarity"
        defaultValue={value}
        aria-label="Rareté"
        onChange={(e) => e.currentTarget.form?.requestSubmit()}
        className="h-8 rounded-carte border border-bordure bg-white px-2 text-libelle-s"
      >
        {rarityOptions.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </form>
  );
}
