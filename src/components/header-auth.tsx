"use client";

import Link from "next/link";
import { Button } from "./ui/button";
import { authClient } from "@/lib/auth/client";
import { ThemeSwitcher } from "./theme-switcher";

// Client-side so the landing page can stay fully static (no cookies read on the server).
const AuthButton = () => {
  const { data: session, isPending } = authClient.useSession();

  return (
    <div className="flex items-center gap-4">
      <ThemeSwitcher />
      {session?.user ? (
        <Button asChild size="sm" variant="outline">
          <Link href="/beranda">Beranda</Link>
        </Button>
      ) : (
        <div
          className={`flex gap-4 transition-opacity ${isPending ? "opacity-0" : "opacity-100"}`}
        >
          <Button asChild size="sm" variant="outline">
            <Link href="/sign-in">Masuk</Link>
          </Button>
          <Button asChild size="sm" variant="default">
            <Link href="/sign-up">Daftar</Link>
          </Button>
        </div>
      )}
    </div>
  );
};

export default AuthButton;
