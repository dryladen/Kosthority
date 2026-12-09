"use client";

import { Label } from "@/components/ui/label";
import { zodResolver } from "@hookform/resolvers/zod";
import { LoaderCircle } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { DatePicker } from "@/components/form-controller/date-picker";
import { Input } from "@/components/form-controller/input";
import { FormActions } from "@/components/form-actions";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { addMonthsToDate, todayJakarta } from "@/lib/dates";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";

const schema = z.object({
  note: z
    .string()
    .trim()
    .min(1, "Tulis janjinya, misalnya: setelah tanah laku"),
  amount: z.string().regex(/^\d*$/, "Jumlah harus berupa angka bulat"),
  review_on: z.string().min(1, "Tanggal tinjau wajib diisi"),
  freeze_fee: z.boolean(),
});
type Values = z.infer<typeof schema>;

// A tenant's promise to pay later, often on a condition. Replaces any promise that is running (ADR 0016).
export function PromiseForm({
  open,
  onOpenChange,
  rentalId,
  tenantName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rentalId: number;
  tenantName: string;
}) {
  const refreshAfter = useRefreshAfter();
  const defaults: Values = {
    note: "",
    amount: "",
    review_on: addMonthsToDate(todayJakarta(), 1),
    freeze_fee: true,
  };
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: defaults,
  });
  const freeze = useWatch({ control: form.control, name: "freeze_fee" });

  const create = api.lateFee.createPromise.useMutation({
    onSuccess: () => {
      toast.success("Janji bayar dicatat");
      form.reset(defaults);
      onOpenChange(false);
      void refreshAfter("rental");
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <ResponsiveDialog
      isOpen={open}
      setIsOpen={(value) =>
        onOpenChange(typeof value === "function" ? value(open) : value)
      }
      title={`Janji bayar ${tenantName}`}
      description="Catat kesepakatannya. Selama janji berjalan, pengingat untuk penyewa ini dilewati."
    >
      <Form {...form}>
        <form
          noValidate
          className="space-y-4"
          onSubmit={form.handleSubmit((values) =>
            create.mutate({
              rental_id: rentalId,
              note: values.note,
              amount: values.amount || undefined,
              review_on: values.review_on,
              freeze_fee: values.freeze_fee,
            }),
          )}
        >
          <Input
            control={form.control}
            name="note"
            label="Janjinya"
            placeholder="Contoh: bayar setelah tanah laku dijual"
            autoComplete="off"
          />
          <Input
            control={form.control}
            name="amount"
            label="Jumlah yang dijanjikan (opsional)"
            placeholder="Contoh: 3000000"
            inputMode="numeric"
          />
          <DatePicker
            control={form.control}
            name="review_on"
            label="Tinjau lagi pada"
          />
          <div>
            <Label className="type-label mb-2 block">Denda selama janji</Label>
            <div
              className="grid grid-cols-2 gap-2"
              role="group"
              aria-label="Denda selama janji"
            >
              <Button
                type="button"
                variant={freeze ? "default" : "outline"}
                onClick={() => form.setValue("freeze_fee", true)}
              >
                Dibekukan
              </Button>
              <Button
                type="button"
                variant={!freeze ? "default" : "outline"}
                onClick={() => form.setValue("freeze_fee", false)}
              >
                Tetap jalan
              </Button>
            </div>
          </div>
          <FormActions>
            <Button
              type="submit"
              className="w-full"
              disabled={create.isPending}
            >
              {create.isPending && (
                <LoaderCircle size={20} className="animate-spin" />
              )}
              Catat janji
            </Button>
          </FormActions>
        </form>
      </Form>
    </ResponsiveDialog>
  );
}
