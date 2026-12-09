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

// Filling a room: pick an existing tenant or create one on the spot, then the lease dates and price.
// Server input: exactly one of tenant_id / new_tenant.
export const assignToRoomSchema = z
    .object({
        house_id: z.string().min(1, "Kamar wajib dipilih"),
        tenant_id: z.string().min(1).optional(),
        new_tenant: z
            .object({
                name: z.string().trim().min(1, "Nama penyewa wajib diisi").max(100, "Nama terlalu panjang"),
                phone: z.string().trim().max(30, "Nomor HP terlalu panjang").optional(),
                ktp_public_id: z.string().regex(/^ktp\/[A-Za-z0-9_-]{6,64}$/, "Foto tidak valid").optional(),
            })
            .optional(),
        move_in: z.string().min(1, "Mulai sewa wajib diisi"),
        move_out: z.string().min(1, "Akhir sewa wajib diisi"),
        monthly_price: rupiahSchema("Harga sewa"),
    })
    .refine((data) => Boolean(data.tenant_id) !== Boolean(data.new_tenant), {
        message: "Pilih penyewa yang ada atau isi penyewa baru",
        path: ["tenant_id"],
    })
    .refine((data) => data.move_out >= data.move_in, {
        message: "Akhir sewa tidak boleh sebelum mulai sewa",
        path: ["move_out"],
    });

// What the form holds while typing.
export const assignTenantFormSchema = z
    .object({
        mode: z.enum(["existing", "new"]),
        house_id: z.string().min(1, "Kamar wajib dipilih"),
        tenant_id: z.string(),
        tenant_name: z.string().trim().max(100, "Nama terlalu panjang"),
        tenant_phone: z.string().trim().max(30, "Nomor HP terlalu panjang"),
        move_in: z.string().min(1, "Mulai sewa wajib diisi"),
        move_out: z.string().min(1, "Akhir sewa wajib diisi"),
        monthly_price: rupiahSchema("Harga sewa"),
    })
    .superRefine((data, ctx) => {
        if (data.mode === "existing" && !data.tenant_id) {
            ctx.addIssue({ code: "custom", path: ["tenant_id"], message: "Pilih penyewa" });
        }
        if (data.mode === "new" && !data.tenant_name) {
            ctx.addIssue({ code: "custom", path: ["tenant_name"], message: "Nama penyewa wajib diisi" });
        }
        if (data.move_in && data.move_out && data.move_out < data.move_in) {
            ctx.addIssue({ code: "custom", path: ["move_out"], message: "Akhir sewa tidak boleh sebelum mulai sewa" });
        }
    });
