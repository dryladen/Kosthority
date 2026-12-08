"use server";

import { encodedRedirect } from "@/utils/utils";
import { auth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

// ADR 0001: single-owner app. There is no sign-up and no password reset by email.
export const signInAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString().trim();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    return encodedRedirect("error", "/sign-in", "Email dan kata sandi wajib diisi.");
  }

  const { error } = await auth.signIn.email({ email, password });

  if (error) {
    // Only real credential failures say "wrong password"; outages and rate limits must not.
    const status = (error as { status?: number }).status;
    const isCredentialError =
      status === 400 || status === 401 || /invalid|credential|password/i.test(error.message ?? "");
    return encodedRedirect(
      "error",
      "/sign-in",
      isCredentialError
        ? "Email atau kata sandi salah."
        : "Belum bisa masuk saat ini. Coba lagi sebentar."
    );
  }

  return redirect("/beranda");
};

export const signOutAction = async () => {
  await auth.signOut();
  return redirect("/sign-in");
};
