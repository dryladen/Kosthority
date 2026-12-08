import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { signOutAction } from "@/app/actions";

// Shown to a signed-in account that is not the owner (ADR 0002: only the admin role may use the app).
export function AccessDenied({ email }: { email: string }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-10 pt-16">
      <Logo size={36} />
      <div className="mt-14 border-t-4 border-double border-rule-strong pt-5">
        <p className="kicker">Akses ditolak</p>
        <h1 className="mt-2 text-[32px] font-bold leading-[1.1] tracking-tight">
          Akun ini tidak punya akses.
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
          Kosthority hanya bisa dipakai oleh pemilik. Anda masuk sebagai{" "}
          <span className="font-semibold text-foreground">{email}</span>. Keluar,
          lalu masuk lagi dengan akun pemilik.
        </p>
      </div>
      <form action={signOutAction} className="mt-8">
        <Button type="submit" variant="secondary" size="lg" className="w-full">
          Keluar
        </Button>
      </form>
    </main>
  );
}
