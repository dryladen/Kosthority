import { z } from "zod";

// Whole-rupiah amount stored as text (ADR 0003): digits only, greater than zero.
export const rupiahSchema = (label: string) =>
  z
    .string()
    .trim()
    .min(1, `${label} wajib diisi`)
    .regex(/^\d+$/, `${label} harus berupa angka bulat tanpa titik atau koma`)
    .refine((value) => Number(value) > 0, `${label} harus lebih dari 0`);
