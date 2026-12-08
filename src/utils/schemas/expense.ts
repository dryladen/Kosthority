import { z } from "zod";
import { rupiahSchema } from "./rupiah";

const meterReading = z
    .string()
    .trim()
    .regex(/^\d+(\.\d+)?$/, "Angka meter harus berupa angka tidak negatif")
    .optional()
    .or(z.literal(""));

export const expenseSchema = z
    .object({
        id: z.string().min(1, "ID wajib diisi").optional(),
        apartment_id: z.string().min(1, "Bangunan wajib dipilih"),
        category: z.enum([
            "electricity",
            "water",
            "maintenance",
            "repair",
            "cleaning",
            "supplies",
            "tax",
            "insurance",
            "other"
        ]),
        description: z.string().min(1, "Keterangan wajib diisi"),
        amount: rupiahSchema("Jumlah"),
        expense_date: z.string().min(1, "Tanggal wajib diisi"),
        meter_reading_before: meterReading,
        meter_reading_after: meterReading,
        receipt_url: z.string().url("Format URL tidak valid").optional().or(z.literal("")),
        note: z.string().optional(),
    })
    .refine(
        (data) => {
            const before = data.meter_reading_before;
            const after = data.meter_reading_after;
            if (!before || !after) return true;
            return Number(after) >= Number(before);
        },
        {
            message: "Meter akhir tidak boleh lebih kecil dari meter awal",
            path: ["meter_reading_after"],
        }
    );

export const expenseCategoryLabels = {
    electricity: "Listrik",
    water: "Air",
    maintenance: "Perawatan",
    repair: "Perbaikan",
    cleaning: "Kebersihan",
    supplies: "Perlengkapan",
    tax: "Pajak",
    insurance: "Asuransi",
    other: "Lainnya"
} as const;
