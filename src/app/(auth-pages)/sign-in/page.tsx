import { signInAction } from "@/app/actions";
import { FormMessage, Message } from "@/components/form-message";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata = { title: "Masuk" };

// Printed-form login (docs/design/DESIGN.md). No sign-up link: registration is closed (ADR 0001).
export default async function Login(props: { searchParams: Promise<Message> }) {
  const searchParams = await props.searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-10 pt-16">
      <Logo size={36} />

      <div className="mt-14 border-t-4 border-double border-rule-strong pt-5">
        <p className="kicker">Buku kas kost</p>
        <h1 className="mt-2 text-[32px] font-bold leading-[1.1] tracking-tight">
          Masuk
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-muted-foreground">
          Sewa, tagihan, dan kas kost Anda dalam satu buku.
        </p>
      </div>

      <form className="mt-8 flex flex-col gap-5">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="email" className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Email
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="username"
            autoCapitalize="none"
            placeholder="nama@email.com"
            required
          />
        </div>
        <div className="flex flex-col gap-0.5">
          <Label htmlFor="password" className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Kata sandi
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        <SubmitButton
          size="lg"
          className="mt-2 w-full"
          pendingText="Masuk..."
          formAction={signInAction}
        >
          Masuk
        </SubmitButton>
        <FormMessage message={searchParams} />
      </form>

      <p className="mt-auto border-t border-border pt-3.5 text-sm leading-relaxed text-muted-foreground">
        Akses khusus pemilik. Pendaftaran akun baru ditutup.
      </p>
    </main>
  );
}
