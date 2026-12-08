"use server";

import { encodedRedirect } from "@/utils/utils";
import { auth } from "@/lib/auth/server";
import { redirect } from "next/navigation";

export const signUpAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();
  const name = formData.get("name")?.toString() || email?.split("@")[0] || "User";

  if (!email || !password) {
    return encodedRedirect(
      "error",
      "/sign-up",
      "Email and password are required",
    );
  }

  const { error } = await auth.signUp.email({
    email,
    name,
    password,
  });

  if (error) {
    return encodedRedirect(
      "error",
      "/sign-up",
      error.message || "Failed to create account",
    );
  }

  return redirect("/beranda");
};

export const signInAction = async (formData: FormData) => {
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const { error } = await auth.signIn.email({
    email,
    password,
  });

  if (error) {
    return encodedRedirect("error", "/sign-in", error.message || "Sign in failed");
  }

  return redirect("/beranda");
};

export const forgotPasswordAction = async (formData: FormData) => {
  const email = formData.get("email")?.toString();

  if (!email) {
    return encodedRedirect("error", "/forgot-password", "Email is required");
  }

  return encodedRedirect(
    "error",
    "/forgot-password",
    "Password reset via email is not configured yet.",
  );
};

export const resetPasswordAction = async (formData: FormData) => {
  const password = formData.get("password") as string;
  const confirmPassword = formData.get("confirmPassword") as string;

  if (!password || !confirmPassword) {
    return encodedRedirect(
      "error",
      "/protected/reset-password",
      "Password and confirm password are required",
    );
  }

  if (password !== confirmPassword) {
    return encodedRedirect(
      "error",
      "/protected/reset-password",
      "Passwords do not match",
    );
  }

  return encodedRedirect(
    "error",
    "/protected/reset-password",
    "Password update is not configured yet.",
  );
};

export const signOutAction = async () => {
  await auth.signOut();
  return redirect("/sign-in");
};
