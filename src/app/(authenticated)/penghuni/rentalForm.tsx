"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddButton } from "@/components/add-button";
import { LoaderCircle } from "lucide-react";
import { FormActions } from "@/components/form-actions";
import { SubmitHandler, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/form-controller/input";

import { useState } from "react";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { z } from "zod";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { rentalSchema } from "@/utils/schemas/rental";
import { Rental } from "@/utils/types";
import { toast } from "sonner";
import { DatePicker } from "@/components/form-controller/date-picker";
import { AssignTenantForm } from "./assignTenantForm";
import SelectBox from "@/components/form-controller/selectionBox";

type Props = {
  data?: Rental;
  title: string;
  description: string;
  modeUpdate: boolean;
  isUpdateOpen?: boolean;
  setUpdateOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  /** Edit mode: secondary actions (delete ...) shown above the save button. */
  extraActions?: React.ReactNode;
};

const RentalEditForm = ({
  data,
  title,
  description,
  modeUpdate,
  isUpdateOpen,
  setUpdateOpen,
  extraActions,
}: Props) => {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fetch rooms and tenants for selection
  const { data: rooms, isLoading: roomsLoading } = api.room.list.useQuery();
  const { data: tenants, isLoading: tenantsLoading } = api.tenant.list.useQuery();


  const form = useForm<z.infer<typeof rentalSchema>>({
    resolver: zodResolver(rentalSchema),
    defaultValues: !modeUpdate ? {
      house_id: "",
      tenant_id: "",
      move_in: "",
      move_out: "",
      monthly_price: "",
      status: "active",
      note: "",
    } : {
      id: data?.id || undefined,
      house_id: data?.house_id || "",
      tenant_id: data?.tenant_id || "",
      move_in: data?.move_in ? data.move_in.slice(0, 10) : "",
      move_out: data?.move_out ? data.move_out.slice(0, 10) : "",
      monthly_price: data?.monthly_price || "",
      status: data?.status || "active",
      note: data?.note || "",
    },
  });

  const refreshAfter = useRefreshAfter();
  const updateRental = api.rental.update.useMutation({
    onSuccess: () => {
      toast.success("Data berhasil diperbarui");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("rental");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal memperbarui data: ${error.message}`);
      setLoading(false);
    },
  });

  const createRental = api.rental.create.useMutation({
    onSuccess: () => {
      toast.success("Data berhasil ditambahkan");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("rental");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal menambah data: ${error.message}`);
      setLoading(false);
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof rentalSchema>> = async (formData) => {
    setLoading(true);

    try {
      if (modeUpdate) {
        if (!formData.id) {
          throw new Error("ID is required for update");
        }
        await updateRental.mutateAsync({
          id: formData.id,
          house_id: formData.house_id,
          tenant_id: formData.tenant_id,
          move_in: formData.move_in,
          move_out: formData.move_out,
          monthly_price: formData.monthly_price,
          status: formData.status,
          note: formData.note,
        });
      } else {
        await createRental.mutateAsync({
          house_id: formData.house_id,
          tenant_id: formData.tenant_id,
          move_in: formData.move_in,
          move_out: formData.move_out,
          monthly_price: formData.monthly_price,
          status: formData.status,
          note: formData.note,
        });
      }
    } catch (error) {
      setLoading(false);
    }
  }; const handleButtonClick = () => {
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
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectBox
                control={form.control}
                name="tenant_id"
                options={
                  tenants?.map((tenant) => ({
                    id: tenant.id,
                    name: `${tenant.name} - ${tenant.phone}`,
                  })) || []
                }
                label="Penyewa"
              />
              <SelectBox
                control={form.control}
                name="house_id"
                options={
                  rooms?.filter(room => room.status === 'available' || (modeUpdate && room.id === data?.house_id)).map((room) => ({
                    id: room.id,
                    name: `${room.apartments.name} - ${room.name}`,
                  })) || []
                }
                label="Kamar"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <DatePicker control={form.control} name="move_in" label="Mulai sewa" />
              <DatePicker control={form.control} name="move_out" label="Akhir sewa" />
            </div>
            <Input
              control={form.control}
              name="monthly_price"
              label="Harga per Bulan (IDR)"
              placeholder="Contoh: 500000"
              inputMode="numeric"
              type="number"
              pattern="[0-9]*"
            />

            {modeUpdate && (
              <SelectBox
                control={form.control}
                name="status"
                label="Status Sewa"
                options={[
                  { id: "active", name: "Aktif" },
                  { id: "completed", name: "Selesai" },
                  { id: "terminated", name: "Dihentikan" },
                  { id: "cancelled", name: "Dibatalkan" },
                ]}
              />
            )}

            <Input
              control={form.control}
              name="note"
              label="Catatan"
              placeholder="Catatan tambahan (opsional)"
              inputMode="text"
              type="text"
              required={false}
            />
            {modeUpdate && extraActions}
            <FormActions>
              <Button
                type="submit"
                className="w-full"
                disabled={loading || (modeUpdate && !form.formState.isDirty)}
              >
                {loading ? (
                  <>
                    <LoaderCircle size={16} className="animate-spin" />
                    {modeUpdate ? "Memperbarui..." : "Menyimpan..."}
                  </>
                ) : (
                  modeUpdate ? "Perbarui Data" : "Simpan Data"
                )}
              </Button>
            </FormActions>
          </form>
        </Form>
      </ResponsiveDialog>
      {!modeUpdate && <AddButton label="Buat sewa" onClick={handleButtonClick} />}
    </>
  );
};

// Creating a lease goes through the same form as filling a room, so a new tenant can be added right there.
function RentalCreate() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <AssignTenantForm open={open} onOpenChange={setOpen} />
      <AddButton label="Buat sewa" onClick={() => setOpen(true)} />
    </>
  );
}

const RentalForm = (props: Props) => (props.modeUpdate ? <RentalEditForm {...props} /> : <RentalCreate />);

export default RentalForm;
