import { z } from "zod";
import { rupiahSchema } from "./rupiah";

export const paymentSchema = z.object({
    id: z.number().min(1, "ID wajib diisi").optional(),
    rental_id: z.number().min(1, "Sewa wajib dipilih"),
    amount: rupiahSchema("Jumlah"),
    note: z.string().optional(),
    /** "rent" settles months, "fee" pays the late fee (ADR 0016). */
    kind: z.enum(["rent", "fee"]).optional(),
    for_month: z.string()
        .min(1, "Bulan wajib diisi")
        .regex(/^\d{4}-\d{2}$/, "Format bulan harus YYYY-MM"),
});
