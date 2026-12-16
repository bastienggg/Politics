/* eslint-disable @next/next/no-img-element -- illustrations vectorielles du Figma */
import { cn } from "@/lib/utils";

/** Enveloppe kraft (composant Figma « Booster », 260 × 340 scellée, 260 × 400 ouverte). */
export function BoosterEnvelope({
  open = false,
  width = 260,
  className,
}: {
  open?: boolean;
  width?: number;
  className?: string;
}) {
  const h = open ? 400 : 340;
  return (
    <div style={{ width, height: (width * h) / 260 }} className={cn("shrink-0", className)}>
      <div
        style={{ zoom: width / 260, height: h }}
        className="relative w-[260px] drop-shadow-[0_18px_18px_#1e123861]"
      >
        {open ? (
          <>
            <img src="/ui/booster/rabat-ouvert.svg" alt="" className="absolute top-0 left-0 h-[120px] w-[260px]" />
            <PeekingCard className="top-[38px] left-[10px] rotate-14 bg-rarete-commune" />
            <PeekingCard className="top-[8px] left-[178px] -rotate-12 bg-rarete-rare" />
            <PeekingCard className="top-[2px] left-[90px] rotate-2 bg-rarete-legendaire" />
            <img src="/ui/booster/kraft-ouvert.svg" alt="" className="absolute top-[60px] left-0 h-[340px] w-[260px]" />
            <Branding top={196} />
          </>
        ) : (
          <>
            <img src="/ui/booster/kraft.svg" alt="" className="absolute inset-0 h-[340px] w-[260px]" />
            <Branding top={136} />
            <img src="/ui/booster/cachet.svg" alt="" className="absolute top-[58px] left-[96px] size-[68px]" />
          </>
        )}
      </div>
    </div>
  );
}

function PeekingCard({ className }: { className: string }) {
  return (
    <div className={cn("absolute h-[110px] w-[78px] rounded-[8px]", className)}>
      <div className="absolute inset-1.5 rounded-[5px] bg-tampon-700" />
    </div>
  );
}

function Branding({ top }: { top: number }) {
  return (
    <>
      <img src="/ui/booster/hemicycle.svg" alt="" className="absolute left-[64px] h-[70.5px] w-[131.6px]" style={{ top: top - 1.5 }} />
      <p className="absolute w-[260px] text-center font-affiche text-affiche-xl text-encre-900" style={{ top: top + 72 }}>
        Polictic’s
      </p>
      <p className="absolute w-[260px] text-center text-libelle-s text-encre-900" style={{ top: top + 128 }}>
        5 personnalités à dépouiller
      </p>
    </>
  );
}
