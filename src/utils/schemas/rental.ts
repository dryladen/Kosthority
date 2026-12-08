import { z } from "zod";
import { rupiahSchema } from "./rupiah";

export const rentalSchema = z
    .object({
        id: z.number().min(1, "ID wajib diisi").optional(),
        house_id: z.string().min(1, "Kamar wajib dipilih"),
        tenant_id: z.string().min(1, "Penyewa wajib dipilih"),
        move_in: z.string().min(1, "Mulai sewa wajib diisi"),
        move_out: z.string().min(1, "Akhir sewa wajib diisi"),
        monthly_price: rupiahSchema("Harga sewa"),
        status: z.enum(["active", "completed", "terminated", "cancelled"]),
        note: z.string().optional(),
    })
    .refine((data) => data.move_out >= data.move_in, {
        message: "Akhir sewa tidak boleh sebelum mulai sewa",
        path: ["move_out"],
    });
