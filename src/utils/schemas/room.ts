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
