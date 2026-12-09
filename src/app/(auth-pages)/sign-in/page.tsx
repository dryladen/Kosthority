import { signInAction } from "@/app/actions";
import { FormMessage, Message } from "@/components/form-message";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata = { title: "Masuk" };

// Login: a ruled blue panel (buku kas paper) with the product's one question, then a rounded sheet holding the form
// within thumb reach. No sign-up link: registration is closed (ADR 0001).
export default async function Login(props: { searchParams: Promise<Message> }) {
  const searchParams = await props.searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-primary">
      <header className="bg-[repeating-linear-gradient(to_bottom,transparent_0,transparent_31px,hsl(var(--primary-foreground)/0.08)_31px,hsl(var(--primary-foreground)/0.08)_32px)] px-6 pb-20 pt-16 text-primary-foreground">
        <Logo size={32} tone="reverse" />
        <p className="type-label mt-12 !text-primary-foreground/70">Buku kas kost</p>
        <h1 className="type-headline mt-2.5">
          Siapa belum bayar,
          <br />
          kamar mana kosong?
        </h1>
        <p className="type-body mt-3.5 text-primary-foreground/80">
          Jawabannya ada di sini, dalam tiga detik.
        </p>
      </header>

      <section className="-mt-8 flex flex-1 flex-col rounded-t-[28px] bg-background px-6 pb-8 pt-7">
        <h2 className="type-heading">Masuk</h2>

        <form className="mt-5 flex flex-col gap-5">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="email" className="type-label">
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
            <Label htmlFor="password" className="type-label">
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
            className="mt-3 w-full"
            pendingText="Masuk..."
            formAction={signInAction}
          >
            Masuk
          </SubmitButton>
          <FormMessage message={searchParams} />
        </form>

        <p className="type-caption mt-auto border-t border-border pt-3.5 text-muted-foreground">
          Akses khusus pemilik. Pendaftaran akun baru ditutup.
        </p>
      </section>
    </main>
  );
}
