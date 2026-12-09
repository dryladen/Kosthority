import { signInAction } from "@/app/actions";
import { FormMessage, Message } from "@/components/form-message";
import { Logo } from "@/components/logo";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const metadata = { title: "Masuk" };

// Login. Mobile: a plain blue panel with the product's one question, then a rounded sheet holding
// the form within thumb reach. Desktop: the same two parts side by side, panel on the left and form on the right.
// No sign-up link: registration is closed (ADR 0001).
export default async function Login(props: { searchParams: Promise<Message> }) {
  const searchParams = await props.searchParams;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-primary md:max-w-none md:flex-row md:bg-background">
      <header className="bg-primary px-6 pb-20 pt-16 text-primary-foreground md:flex md:w-1/2 md:flex-col md:justify-between md:px-14 md:py-14">
        <Logo size={32} tone="reverse" />
        <div>
          <p className="type-label mt-12 !text-primary-foreground/70 md:mt-0">Buku kas kost</p>
          <h1 className="type-headline mt-2.5 md:text-[44px]">
            Siapa belum bayar,
            <br />
            kamar mana kosong?
          </h1>
          <p className="type-body mt-3.5 text-primary-foreground/80 md:mt-5 md:max-w-sm">
            Jawabannya ada di sini, dalam tiga detik.
          </p>
        </div>
      </header>

      <section className="-mt-8 flex flex-1 flex-col rounded-t-[28px] bg-background px-6 pb-8 pt-7 md:mt-0 md:w-1/2 md:flex-none md:justify-center md:rounded-none md:px-14 md:py-14">
        <div className="flex flex-1 flex-col md:mx-auto md:w-full md:max-w-sm md:flex-none">
          <h2 className="type-title">Masuk</h2>

          <form className="mt-5 flex flex-col gap-5 md:mt-8">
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

          <p className="type-caption mt-auto border-t border-border pt-3.5 text-muted-foreground md:mt-10">
            Akses khusus pemilik. Pendaftaran akun baru ditutup.
          </p>
        </div>
      </section>
    </main>
  );
}
