"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
import { roomSchema } from "@/utils/schemas/room";
import { Room } from "@/utils/types";
import { toast } from "sonner";

type Props = {
  data?: Room;
  title: string;
  description: string;
  modeUpdate: boolean;
  isUpdateOpen?: boolean;
  setUpdateOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  /** Edit mode: secondary actions (delete ...) shown above the save button. */
  extraActions?: React.ReactNode;
  /** Create mode only: let a parent (the add menu) own open/closed and hide the built-in add button. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
};

const RoomForm = ({
  data,
  title,
  description,
  modeUpdate,
  isUpdateOpen,
  setUpdateOpen,
  extraActions,
  open,
  onOpenChange,
  hideTrigger,
}: Props) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isOpen = open ?? internalOpen;
  const setIsOpen: React.Dispatch<React.SetStateAction<boolean>> = (value) => {
    const next = typeof value === "function" ? value(isOpen) : value;
    (onOpenChange ?? setInternalOpen)(next);
  };
  const [loading, setLoading] = useState(false);
  // ADR 0005: occupied follows active rentals, so it is never picked by hand.
  const isOccupied = modeUpdate && data?.status === "occupied";

  // Fetch apartments for selection
  const { data: apartments, isLoading: apartmentsLoading } = api.apartment.list.useQuery();

  const form = useForm<z.infer<typeof roomSchema>>({
    resolver: zodResolver(roomSchema),
    defaultValues: !modeUpdate ? {
      name: "",
      status: "available",
      price: "",
      apartment_id: "",
    } : {
      id: data?.id || "",
      name: data?.name || "",
      status: (data?.status as z.infer<typeof roomSchema>["status"]) || "available",
      price: data?.price || "",
      apartment_id: data?.apartment_id || "",
    },
  });

  const refreshAfter = useRefreshAfter();
  const updateRoom = api.room.update.useMutation({
    onSuccess: () => {
      toast.success("Data berhasil diperbarui");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("room");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal memperbarui data: ${error.message}`);
      setLoading(false);
    },
  });

  const createRoom = api.room.create.useMutation({
    onSuccess: () => {
      toast.success("Data berhasil ditambahkan");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("room");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal menambah data: ${error.message}`);
      setLoading(false);
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof roomSchema>> = async (formData) => {
    setLoading(true);
    
    try {
      if (modeUpdate) {
        await updateRoom.mutateAsync({
          id: formData.id ?? "",
          name: formData.name,
          status: formData.status,
          price: formData.price,
          apartment_id: formData.apartment_id,
        });
      } else {
        await createRoom.mutateAsync({
          name: formData.name,
          status: formData.status,
          price: formData.price,
          apartment_id: formData.apartment_id,
        });
      }
    } catch (error) {
    }
  };

  const handleOpenChange = (open: boolean) => {
    if (modeUpdate) {
      setUpdateOpen?.(open);
    } else {
      setIsOpen(open);
    }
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
          <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="space-y-4">
            <Input
              control={form.control}
              name="name"
              label="Nama Kamar"
              placeholder="Contoh: Kamar 01"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange} disabled={isOccupied}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="available">Kosong</SelectItem>
                        {isOccupied && (
                          <SelectItem value="occupied">Terisi (mengikuti sewa aktif)</SelectItem>
                        )}
                        <SelectItem value="maintenance">Perawatan</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Input
                control={form.control}
                name="price"
                label="Harga (IDR)"
                placeholder="Contoh: 500000"
                inputMode="numeric"
                type="number"
                pattern="[0-9]*"
              />
            </div>
            <FormField
              control={form.control}
              name="apartment_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Bangunan</FormLabel>
                  <Select
                    value={field.value || ""}
                    onValueChange={field.onChange}
                    disabled={apartmentsLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={apartmentsLoading ? "Memuat..." : "Pilih bangunan"} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {apartments?.map((apartment) => (
                        <SelectItem key={apartment.id} value={apartment.id}>
                          {apartment.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            {modeUpdate && extraActions}
            <FormActions>
              <Button
                type="submit"
                className="w-full"
                disabled={loading || (modeUpdate && !form.formState.isDirty)}
              >
                {loading && <LoaderCircle size={24} className="animate-spin" />}
                Simpan
              </Button>
            </FormActions>
          </form>
        </Form>
      </ResponsiveDialog>
      {!modeUpdate && !hideTrigger && <AddButton label="Tambah kamar" onClick={handleButtonClick} />}
    </>
  );
};

export default RoomForm;
