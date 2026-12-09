import { z } from "zod";
import { rupiahSchema } from "./rupiah";

// ADR 0005: occupied is derived from rentals, maintenance is set by hand.
export const roomStatuses = ["available", "occupied", "maintenance"] as const;

export const roomStatusLabels = {
    available: "Kosong",
    occupied: "Terisi",
    maintenance: "Perawatan",
} as const;

export const roomSchema = z.object({
    id: z.string().min(1, "ID wajib diisi").optional(),
    name: z.string().min(1, "Nama kamar wajib diisi"),
    status: z.enum(roomStatuses),
    price: rupiahSchema("Harga"),
    apartment_id: z.string().min(1, "Bangunan wajib dipilih"),
});

// Creating many rooms at once (first-time setup of a building).
export const BULK_ROOM_MAX = 100;

// What the server accepts: real numbers.
export const bulkRoomSchema = z.object({
    apartment_id: z.string().min(1, "Bangunan wajib dipilih"),
    prefix: z.string().trim().max(40, "Awalan terlalu panjang (maksimal 40 huruf)"),
    start: z.number().int().min(1, "Nomor awal minimal 1").max(9999, "Nomor awal maksimal 9999"),
    count: z
        .number()
        .int()
        .min(1, "Jumlah kamar minimal 1")
        .max(BULK_ROOM_MAX, `Jumlah kamar maksimal ${BULK_ROOM_MAX} sekali buat`),
    price: rupiahSchema("Harga"),
});

// What the form holds while typing: text, converted to numbers on submit.
export const bulkRoomFormSchema = z.object({
    apartment_id: z.string().min(1, "Bangunan wajib dipilih"),
    prefix: z.string().trim().max(40, "Awalan terlalu panjang (maksimal 40 huruf)"),
    start: z
        .string()
        .trim()
        .regex(/^\d+$/, "Nomor awal harus berupa angka")
        .refine((v) => Number(v) >= 1 && Number(v) <= 9999, "Nomor awal 1 sampai 9999"),
    count: z
        .string()
        .trim()
        .regex(/^\d+$/, "Jumlah kamar harus berupa angka")
        .refine(
            (v) => Number(v) >= 1 && Number(v) <= BULK_ROOM_MAX,
            `Jumlah kamar 1 sampai ${BULK_ROOM_MAX}`
        ),
    price: rupiahSchema("Harga"),
});
