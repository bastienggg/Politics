import { describe, expect, it } from "vitest";
import { emailSchema, passwordSchema, safeRedirectPath, usernameSchema } from "@/lib/validation";

describe("safeRedirectPath", () => {
  it.each(["/boosters", "/collection?vue=obtenues", "/marche/robespierre#offres", "/"])("garde le chemin interne %s", (p) => {
    expect(safeRedirectPath(p)).toBe(p);
  });

  it.each([
    ["URL absolue", "https://evil.example"],
    ["protocole relatif", "//evil.example"],
    ["barre inverse", "/\\evil.example"],
    ["tabulation (effacée par le navigateur)", "/\t/evil.example"],
    ["retour à la ligne", "/\n/evil.example"],
    ["retour chariot", "/\r/evil.example"],
    ["javascript:", "javascript:alert(1)"],
    ["chemin relatif", "boosters"],
    ["trop long", "/" + "a".repeat(600)],
  ])("refuse %s", (_, p) => {
    expect(safeRedirectPath(p, "/repli")).toBe("/repli");
  });

  it("refuse ce qui n'est pas une chaîne", () => {
    expect(safeRedirectPath(undefined)).toBe("/");
    expect(safeRedirectPath(["/boosters"])).toBe("/");
  });

  it("ne sort jamais du site, quel que soit le chemin", () => {
    for (const p of ["/%2F%2Fevil.example", "/./..//evil.example", "/a/../../evil.example"]) {
      const out = safeRedirectPath(p, "/repli");
      expect(new URL(out, "https://politics.test").origin).toBe("https://politics.test");
    }
  });
});

describe("usernameSchema", () => {
  it("accepte lettres, chiffres et _", () => {
    expect(usernameSchema.parse("  Camille_Vote42 ")).toBe("Camille_Vote42");
  });
  it.each(["ab", "a".repeat(21), "avec espace", "accentué", "<script>", "a-b"])("refuse « %s »", (v) => {
    expect(usernameSchema.safeParse(v).success).toBe(false);
  });
});

describe("passwordSchema et emailSchema", () => {
  it("impose 8 caractères minimum", () => {
    expect(passwordSchema.safeParse("court").success).toBe(false);
    expect(passwordSchema.safeParse("assez-long-42").success).toBe(true);
  });
  it("valide les adresses e-mail", () => {
    expect(emailSchema.safeParse("pas-un-email").success).toBe(false);
    expect(emailSchema.safeParse("joueur@example.test").success).toBe(true);
  });
});
