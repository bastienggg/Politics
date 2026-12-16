import { createCn } from "cn/config";

/**
 * Fusion de classes Tailwind. Les tailles du design (text-corps-m…) sont
 * déclarées pour ne pas être confondues avec une couleur text-* et supprimées.
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "affiche-xl",
            "affiche-l",
            "affiche-m",
            "affiche-s",
            "affiche-xs",
            "titre-l",
            "titre-s",
            "corps-l",
            "corps-m",
            "corps-s",
            "libelle-l",
            "libelle-m",
            "libelle-s",
            "libelle-xs",
          ],
        },
      ],
    },
  },
});
