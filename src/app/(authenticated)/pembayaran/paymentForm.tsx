"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AddButton } from "@/components/add-button";
import { Info, LoaderCircle } from "lucide-react";
import { FormActions } from "@/components/form-actions";
import { SubmitHandler, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/form-controller/input";
import SelectBox from "@/components/form-controller/selectionBox";

import { useState, useEffect } from "react";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { z } from "zod";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { paymentSchema } from "@/utils/schemas/payment";
import { Payment } from "@/utils/types";
import { toast } from "sonner";
import { currentMonthJakarta } from "@/lib/dates";
import { formatNumberId, formatRupiah } from "@/lib/money";

type Props = {
  data?: Payment;
  title: string;
  description: string;
  modeUpdate: boolean;
  isUpdateOpen?: boolean;
  setUpdateOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  /** Edit mode: secondary actions (delete ...) shown above the save button. */
  extraActions?: React.ReactNode;
  preSelectedRentalId?: string;
  autoOpen?: boolean;
};

const PaymentForm = ({
  data,
  title,
  description,
  modeUpdate,
  isUpdateOpen,
  setUpdateOpen,
  extraActions,
  preSelectedRentalId,
  autoOpen,
}: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fetch rentals for selection
  const { data: rentals, isLoading: rentalsLoading } =
    api.rental.list.useQuery();

  const form = useForm<z.infer<typeof paymentSchema>>({
    resolver: zodResolver(paymentSchema),
    defaultValues: !modeUpdate
      ? {
          rental_id: preSelectedRentalId
            ? parseInt(preSelectedRentalId)
            : undefined,
          amount: "",
          kind: "rent" as const,
          note: "",
          for_month: currentMonthJakarta(), // Current month (YYYY-MM, Asia/Jakarta)
        }
      : {
          id: data?.id || undefined,
          rental_id: data?.rental_id || undefined,
          amount: data?.amount || "",
          kind: data?.kind ?? ("rent" as const),
          note: data?.note || "",
          for_month: data?.for_month ? data.for_month.slice(0, 7) : "", // Convert from date to month
        },
  });

  // Auto-open dialog if rental is pre-selected
  useEffect(() => {
    if ((preSelectedRentalId || autoOpen) && !modeUpdate) {
      setIsOpen(true);
    }
  }, [preSelectedRentalId, autoOpen, modeUpdate]);

  // Pre-fill the amount from the chosen rental, but never over something the owner already typed: the rentals query
  // refetches on window focus and after every change, and that used to reset a partial payment to the full price.
  useEffect(() => {
    if (
      preSelectedRentalId &&
      rentals &&
      !modeUpdate &&
      !form.getFieldState("amount").isDirty
    ) {
      const rental = rentals.find(
        (r) => r.id === parseInt(preSelectedRentalId),
      );
      if (rental) {
        form.setValue("amount", rental.monthly_price);
      }
    }
  }, [preSelectedRentalId, rentals, modeUpdate, form]);

  // Watch rental_id to auto-fill amount based on monthly price
  const selectedRentalId = form.watch("rental_id");
  const selectedRental = rentals?.find(
    (rental) => rental.id === selectedRentalId,
  );

  // Watch for_month to check existing payments
  const selectedMonth = form.watch("for_month");

  // Fetch existing payments for selected rental and month
  const { data: existingPayments } = api.payment.getByRentalId.useQuery(
    selectedRentalId?.toString() || "",
    { enabled: !!selectedRentalId },
  );

  // Check if there are existing payments for the selected month
  const existingPaymentsForMonth =
    existingPayments?.filter(
      (payment) =>
        payment.kind !== "fee" &&
        payment.for_month.startsWith(selectedMonth || ""),
    ) || [];
  const kind = form.watch("kind") ?? "rent";

  const totalExistingAmount = existingPaymentsForMonth.reduce(
    (sum, payment) => sum + parseFloat(payment.amount),
    0,
  );

  const monthlyPrice = selectedRental
    ? parseFloat(selectedRental.monthly_price)
    : 0;

  // Auto-fill amount when rental is selected (only for new payments)
  const handleRentalChange = (rentalId: number) => {
    const rental = rentals?.find((r) => r.id === rentalId);
    if (rental && !modeUpdate) {
      form.setValue("amount", rental.monthly_price);
    }
  };

  const refreshAfter = useRefreshAfter();
  const updatePayment = api.payment.update.useMutation({
    onSuccess: () => {
      toast.success("Data berhasil diperbarui");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("payment");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal memperbarui data: ${error.message}`);
      setLoading(false);
    },
  });

  const createPayment = api.payment.create.useMutation({
    onSuccess: () => {
      toast.success("Pembayaran berhasil dicatat");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("payment");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal mencatat pembayaran: ${error.message}`);
      setLoading(false);
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof paymentSchema>> = async (
    formData,
  ) => {
    setLoading(true);

    try {
      if (modeUpdate) {
        await updatePayment.mutateAsync({
          id: formData.id ?? undefined,
          rental_id: formData.rental_id,
          amount: formData.amount,
          kind: formData.kind,
          note: formData.note,
          for_month: formData.for_month, // Send as YYYY-MM, server will convert to YYYY-MM-DD
        });
      } else {
        await createPayment.mutateAsync({
          rental_id: formData.rental_id,
          amount: formData.amount,
          kind: formData.kind,
          note: formData.note,
          for_month: formData.for_month, // Send as YYYY-MM, server will convert to YYYY-MM-DD
        });
      }
    } catch (error) {}
  };

  const handleButtonClick = () => {
    setIsOpen(true);
  };

  return (
    <>
      <ResponsiveDialog
        isOpen={modeUpdate ? isUpdateOpen : isOpen}
        setIsOpen={modeUpdate ? setUpdateOpen : setIsOpen}
        title={title}
        description={description}
      >
        <Form {...form}>
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <SelectBox
              control={form.control}
              name="rental_id"
              label="Kontrak sewa"
              placeholder={rentalsLoading ? "Memuat..." : "Pilih kontrak sewa"}
              disabled={rentalsLoading || modeUpdate}
              onValueChange={(id) => handleRentalChange(Number(id))}
              options={(rentals ?? []).map((rental) => ({
                id: rental.id,
                name: rental.tenants?.name || "Tanpa nama",
                description: `${rental.houses?.apartments?.name} · ${rental.houses?.name} · ${formatRupiah(rental.monthly_price)} per bulan`,
              }))}
            />

            {selectedRental && (
              <div className="rounded-xl border border-border bg-card p-3">
                <p className="type-label">Penyewa</p>
                <p className="type-body font-semibold">
                  {selectedRental.tenants?.name}
                </p>
                <p className="type-caption text-muted-foreground">
                  {selectedRental.houses?.apartments?.name} ·{" "}
                  {selectedRental.houses?.name} ·{" "}
                  {formatRupiah(selectedRental.monthly_price)} per bulan
                </p>
              </div>
            )}

            {selectedRentalId && (
              <div
                className="grid grid-cols-2 gap-2"
                role="group"
                aria-label="Jenis pembayaran"
              >
                <Button
                  type="button"
                  variant={kind === "rent" ? "default" : "outline"}
                  onClick={() => form.setValue("kind", "rent", { shouldDirty: true })}
                >
                  Sewa
                </Button>
                <Button
                  type="button"
                  variant={kind === "fee" ? "default" : "outline"}
                  onClick={() => form.setValue("kind", "fee", { shouldDirty: true })}
                >
                  Denda
                </Button>
              </div>
            )}

            {!selectedRentalId && (
              <p className="type-caption flex items-start gap-2 rounded-xl bg-accent px-3 py-2.5 text-primary">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                Pilih kontrak sewa dulu untuk melanjutkan.
              </p>
            )}

            {/* Payments already recorded for this month: the new amount is added on top. */}
            {!modeUpdate &&
              kind === "rent" &&
              existingPaymentsForMonth.length > 0 &&
              selectedMonth && (
                <div className="rounded-xl border border-maint/40 bg-maint/10 p-3">
                  <p className="type-label !text-maint">
                    Sudah ada pembayaran bulan ini
                  </p>
                  <ul className="type-caption mt-1 space-y-0.5">
                    {existingPaymentsForMonth.map((payment, index) => (
                      <li key={index} className="flex items-baseline gap-2">
                        <span className="text-muted-foreground">
                          {payment.note || "Pembayaran"}
                        </span>
                        <span className="leader" aria-hidden="true" />
                        <span className="type-amount !text-sm">
                          {formatNumberId(payment.amount)}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="type-caption mt-1.5 font-semibold">
                    {totalExistingAmount >= monthlyPrice
                      ? `Sudah lunas, lebih ${formatRupiah(totalExistingAmount - monthlyPrice)}.`
                      : `Kurang ${formatRupiah(monthlyPrice - totalExistingAmount)} lagi.`}
                  </p>
                  <p className="type-fine text-muted-foreground">
                    Pembayaran baru ditambahkan ke total bulan ini.
                  </p>
                </div>
              )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                control={form.control}
                name="for_month"
                label="Untuk Bulan"
                type="month"
                placeholder="Pilih bulan"
                disabled={!selectedRentalId}
              />
              <Input
                control={form.control}
                name="amount"
                label="Jumlah Bayar (IDR)"
                placeholder="Contoh: 500000"
                inputMode="numeric"
                type="number"
                pattern="[0-9]*"
                disabled={!selectedRentalId}
              />
            </div>

            <Input
              control={form.control}
              name="note"
              label="Catatan"
              placeholder="Catatan pembayaran (opsional)"
              inputMode="text"
              type="text"
              required={false}
              disabled={!selectedRentalId}
            />

            {modeUpdate && extraActions}

            <FormActions>
              <Button
                type="submit"
                className="w-full"
                disabled={loading || !selectedRentalId || (modeUpdate && !form.formState.isDirty)}
              >
                {loading && <LoaderCircle size={24} className="animate-spin" />}
                {modeUpdate ? "Update" : "Catat Pembayaran"}
              </Button>
            </FormActions>
          </form>
        </Form>
      </ResponsiveDialog>
      {!modeUpdate && (
        <AddButton
          label={
            preSelectedRentalId
              ? `Catat pembayaran untuk ${rentals?.find((r) => r.id === parseInt(preSelectedRentalId))?.tenants?.name || "penyewa"}`
              : "Catat pembayaran"
          }
          onClick={handleButtonClick}
        />
      )}
    </>
  );
};

export default PaymentForm;
