import { z } from "zod";

/** Cloudinary public id of an uploaded KTP photo. Only ids from our own signed upload are accepted. */
export const KTP_PUBLIC_ID = /^ktp\/[A-Za-z0-9_-]{6,64}$/;

export const tenantSchema = z.object({
    id: z.string().min(1, "ID is required").optional(),
    name: z.string().optional(),
    phone: z.string().optional(),
    ktp_address: z.string().optional(),
    note: z.string().optional(),
    ktp_public_id: z.string().regex(KTP_PUBLIC_ID, "Foto tidak valid").optional(),
});
