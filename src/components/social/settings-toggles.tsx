"use client";

import { useEffect, useState, useTransition } from "react";
import { BellRing, Volume2 } from "lucide-react";
import { deletePushSubscriptionAction, savePushSubscriptionAction, setNotificationPrefAction } from "@/lib/social/actions";
import { safely } from "@/lib/safely";
import { play, setSoundEnabled, useSoundEnabled } from "@/lib/sound";
import { cn } from "@/lib/utils";

function Switch({ checked, disabled, onChange, label }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative h-7 w-12 shrink-0 before:absolute before:-inset-2.5 rounded-full transition after:absolute after:top-0.5 after:left-0.5 after:size-6 after:rounded-full after:bg-white after:transition disabled:opacity-50",
        checked ? "bg-tampon-500 after:translate-x-5" : "bg-creux",
      )}
    />
  );
}

export function Row({ icon, label, hint, children }: { icon: React.ReactNode; label: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <span className="text-encre-900">{icon}</span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-libelle-l text-encre-900">{label}</span>
        {hint && <span className="text-corps-s text-encre-600">{hint}</span>}
      </span>
      {children}
    </div>
  );
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type PushState = "loading" | "unsupported" | "install" | "denied" | "off" | "on";

function isIos() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}
function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
}

/** Notifications push sur cet appareil. */
export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const [state, setState] = useState<PushState>("loading");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();

  useEffect(() => {
    (async () => {
      if (!publicKey) return setState("unsupported");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        // Sur iPhone, le push n'existe que dans l'app ajoutée à l'écran d'accueil.
        return setState(isIos() && !isStandalone() ? "install" : "unsupported");
      }
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = await reg?.pushManager.getSubscription();
      setState(sub ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, [publicKey]);

  function toggle(on: boolean) {
    setError(undefined);
    start(async () => {
      try {
        const reg = await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        if (on) {
          const permission = await Notification.requestPermission();
          if (permission !== "granted") {
            setState(permission === "denied" ? "denied" : "off");
            return;
          }
          const sub =
            (await reg.pushManager.getSubscription()) ??
            (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey!) }));
          const r = await savePushSubscriptionAction(sub.toJSON());
          if (!r.ok) throw new Error(r.message);
          setState("on");
          play("success");
        } else {
          const sub = await reg.pushManager.getSubscription();
          if (sub) {
            await deletePushSubscriptionAction(sub.endpoint);
            await sub.unsubscribe();
          }
          setState("off");
          play("tap");
        }
      } catch (e) {
        setError(e instanceof Error && e.message ? e.message : "Impossible d’activer les notifications.");
        play("error");
      }
    });
  }

  const hint: Record<PushState, React.ReactNode> = {
    loading: "…",
    unsupported: "Ce navigateur ne gère pas les notifications.",
    install: "Sur iPhone : ajoute d’abord Politics à l’écran d’accueil (Partager → Sur l’écran d’accueil), puis ouvre l’app.",
    denied: "Bloquées. Autorise-les dans les réglages de ton téléphone pour Politics.",
    off: "Désactivées sur cet appareil.",
    on: "Activées sur cet appareil.",
  };

  return (
    <>
      <Row icon={<BellRing className="size-5" />} label="Notifications sur cet appareil" hint={hint[state]}>
        <Switch
          label="Notifications sur cet appareil"
          checked={state === "on"}
          disabled={pending || !(state === "on" || state === "off")}
          onChange={toggle}
        />
      </Row>
      {error && (
        <p role="alert" className="px-4 pb-3 text-corps-s text-erreur">
          {error}
        </p>
      )}
    </>
  );
}

/** Types de notifications (enregistrés sur le compte, valables pour tous les appareils). */
export function PrefToggle({
  pref,
  initial,
  icon,
  label,
  hint,
}: {
  pref: "notifyBoosterReady" | "notifySales" | "notifyFriends" | "notifyWishlist";
  initial: boolean;
  icon: React.ReactNode;
  label: string;
  hint?: string;
}) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <Row icon={icon} label={label} hint={hint}>
      <Switch
        label={label}
        checked={on}
        disabled={pending}
        onChange={(v) => {
          setOn(v);
          play("tap");
          start(async () => {
            const r = await safely(() => setNotificationPrefAction(pref, v), { ok: false });
            if (!r.ok) setOn(!v);
          });
        }}
      />
    </Row>
  );
}

export function SoundToggle() {
  const on = useSoundEnabled();
  return (
    <Row icon={<Volume2 className="size-5" />} label="Effets sonores" hint="Ouverture des boosters, cartes rares, ventes.">
      <Switch label="Effets sonores" checked={on} onChange={setSoundEnabled} />
    </Row>
  );
}
