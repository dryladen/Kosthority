"use client";

import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/trpc/react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Daily bill reminder switch (docs/adr/0015). Web Push needs a service worker, a permission asked from a tap,
// and on iPhone the app installed to the Home Screen first.

type State =
  | "loading"
  | "unconfigured" // no VAPID key in this deployment
  | "unsupported" // browser cannot do push at all
  | "needs-install" // iPhone / iPad, app not on the Home Screen yet
  | "denied" // notifications blocked in the browser or phone settings
  | "off"
  | "on";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  // iPadOS reports itself as a Mac with touch.
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export function PushToggle({
  className,
  variant = "full",
}: {
  className?: string;
  /** `icon` is a single bell button for toolbars; the explanation moves into its tooltip and a toast. */
  variant?: "full" | "icon";
}) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);

  const utils = api.useUtils();
  const subscribe = api.push.subscribe.useMutation();
  const unsubscribe = api.push.unsubscribe.useMutation();

  const register = useCallback(
    () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    const set = (next: State) => !cancelled && setState(next);

    async function detect() {
      if (!publicKey) return set("unconfigured");
      if (isIos() && !isStandalone()) return set("needs-install");
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        return set("unsupported");
      }
      if (Notification.permission === "denied") return set("denied");

      const registration = await register();
      const existing = await registration.pushManager.getSubscription();
      if (!existing) return set("off");

      // Trust the server's record: the subscription may have been removed after a failed send.
      const { subscribed } = await utils.push.status.fetch({ endpoint: existing.endpoint });
      set(subscribed ? "on" : "off");
    }

    detect().catch(() => set("unsupported"));
    return () => {
      cancelled = true;
    };
  }, [publicKey, register, utils]);

  async function enable() {
    if (!publicKey) return;
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "off");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const sub =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));
      const json = sub.toJSON();
      if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
        throw new Error("Langganan notifikasi tidak lengkap.");
      }
      await subscribe.mutateAsync({
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
      });
      setState("on");
      toast.success("Pengingat harian diaktifkan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengaktifkan pengingat");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    try {
      const registration = await navigator.serviceWorker.ready;
      const sub = await registration.pushManager.getSubscription();
      if (sub) {
        await unsubscribe.mutateAsync({ endpoint: sub.endpoint });
        await sub.unsubscribe();
      }
      setState("off");
      toast.success("Pengingat harian dimatikan");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mematikan pengingat");
    } finally {
      setBusy(false);
    }
  }

  // Nothing to offer: stay out of the way instead of showing a dead control.
  if (state === "loading" || state === "unconfigured" || state === "unsupported") return null;

  const hint: Record<Exclude<State, "loading" | "unconfigured" | "unsupported">, string> = {
    "needs-install":
      "Di iPhone, pasang dulu ke layar utama: ketuk tombol Bagikan lalu Tambah ke Layar Utama, buka dari ikonnya, baru aktifkan di sini.",
    denied: "Notifikasi diblokir. Izinkan lagi lewat pengaturan browser atau pengaturan aplikasi di ponsel.",
    off: "Setiap pagi pukul 08.00, hanya bila ada tagihan jatuh tempo atau menunggak.",
    on: "Aktif di perangkat ini. Dikirim setiap pagi pukul 08.00 bila ada yang perlu ditagih.",
  };

  if (variant === "icon") {
    const Icon = state === "on" ? BellRing : state === "denied" ? BellOff : Bell;
    const title =
      state === "on"
        ? "Pengingat tagihan aktif. Ketuk untuk mematikan."
        : state === "off"
          ? "Aktifkan pengingat tagihan harian (08.00)"
          : hint[state];
    return (
      <Button
        type="button"
        variant="ghost"
        disabled={busy}
        aria-label={state === "on" ? "Matikan pengingat tagihan" : "Pengingat tagihan"}
        title={title}
        className={cn("h-9 w-9 p-0", state === "on" ? "text-primary" : "text-muted-foreground", className)}
        onClick={() => {
          if (state === "on") void disable();
          else if (state === "off") void enable();
          else toast(hint[state]);
        }}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
      </Button>
    );
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between gap-3">
        <p className="type-label">Pengingat tagihan</p>
        {(state === "off" || state === "on") && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={state === "on" ? disable : enable}
          >
            {state === "on" ? "Matikan" : "Aktifkan"}
          </Button>
        )}
      </div>
      <p className="type-caption mt-1.5 text-muted-foreground">{hint[state]}</p>
    </div>
  );
}
