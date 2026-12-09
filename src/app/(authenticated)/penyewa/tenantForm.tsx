"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { AddButton } from "@/components/add-button";
import { LoaderCircle } from "lucide-react";
import { FormActions } from "@/components/form-actions";
import { SubmitHandler, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/form-controller/input";
import { Label } from "@/components/ui/label";
import { KtpFrame, useKtpUploader, useStagedKtp } from "./ktpFrame";

import { useState } from "react";
import { ResponsiveDialog } from "@/components/responsive-dialog";
import { z } from "zod";
import { api } from "@/trpc/react";
import { useRefreshAfter } from "@/trpc/use-refresh";
import { tenantSchema } from "@/utils/schemas/tenant";
import { Tenant } from "@/utils/types";
import { toast } from "sonner";

type Props = {
  data?: Tenant;
  title: string;
  description: string;
  modeUpdate: boolean;
  isUpdateOpen?: boolean;
  setUpdateOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  /** Edit mode: secondary actions (delete ...) shown above the save button. */
  extraActions?: React.ReactNode;
};

const TenantForm = ({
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

  const form = useForm<z.infer<typeof tenantSchema>>({
    resolver: zodResolver(tenantSchema),
    defaultValues: !modeUpdate
      ? {
          name: "",
          phone: "",
          ktp_address: "",
          note: "",
        }
      : {
          id: data?.id || "",
          name: data?.name || "",
          phone: data?.phone || "",
          ktp_address: data?.ktp_address || "",
          note: data?.note || "",
        },
  });

  const refreshAfter = useRefreshAfter();
  const updateTenant = api.tenant.update.useMutation({
    onSuccess: () => {
      toast.success("Data berhasil diperbarui");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("tenant");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal memperbarui data: ${error.message}`);
      setLoading(false);
    },
  });

  const staged = useStagedKtp();
  const uploadKtp = useKtpUploader();

  const createTenant = api.tenant.create.useMutation({
    onSuccess: () => {
      staged.clear();
      toast.success("Data berhasil ditambahkan");
      form.reset();
      setUpdateOpen ? setUpdateOpen(false) : setIsOpen(false);
      void refreshAfter("tenant");
      setLoading(false);
    },
    onError: (error) => {
      toast.error(`Gagal menambah data: ${error.message}`);
      setLoading(false);
    },
  });

  const onSubmit: SubmitHandler<z.infer<typeof tenantSchema>> = async (
    formData,
  ) => {
    setLoading(true);

    try {
      if (modeUpdate) {
        await updateTenant.mutateAsync({
          id: formData.id ?? "",
          name: formData.name,
          phone: formData.phone,
          ktp_address: formData.ktp_address,
          note: formData.note,
        });
      } else {
        // A KTP photo picked now is uploaded first; its id is saved with the new tenant.
        const ktpPublicId = staged.file
          ? await uploadKtp(staged.file)
          : undefined;
        await createTenant.mutateAsync({
          ktp_public_id: ktpPublicId,
          name: formData.name,
          phone: formData.phone,
          ktp_address: formData.ktp_address,
          note: formData.note,
        });
      }
    } catch (error) {
      // Server errors are already shown by the mutation; this is for the photo upload.
      if (!(error && typeof error === "object" && "shape" in error)) {
        toast.error(
          error instanceof Error ? error.message : "Gagal menyimpan data",
        );
      }
      setLoading(false);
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
          <form
            onSubmit={form.handleSubmit(onSubmit)}
            noValidate
            className="space-y-4"
          >
            <Input
              control={form.control}
              name="name"
              label="Nama"
              placeholder="Contoh: Budi Santoso"
            />
            <Input
              control={form.control}
              name="phone"
              label="No. Telepon"
              placeholder="Contoh: 08123456789"
              inputMode="tel"
              type="tel"
            />
            <Input
              control={form.control}
              name="ktp_address"
              label="Alamat KTP"
              placeholder="Contoh: Jl. Raya No. 123, Jakarta"
              inputMode="text"
              type="text"
            />
            <Input
              control={form.control}
              name="note"
              label="Catatan"
              placeholder="Catatan tambahan (opsional)"
              inputMode="text"
              type="text"
              required={false}
            />
            {!modeUpdate && (
              <div>
                <Label className="type-label mb-2 block">
                  Foto KTP (opsional)
                </Label>
                <KtpFrame
                  src={staged.previewUrl}
                  onPick={staged.pick}
                  onRemove={staged.clear}
                />
              </div>
            )}
            {modeUpdate && extraActions}
            <FormActions>
              <Button type="submit" className="w-full" disabled={loading || (modeUpdate && !form.formState.isDirty)}>
                {loading && <LoaderCircle size={24} className="animate-spin" />}
                Simpan
              </Button>
            </FormActions>
          </form>
        </Form>
      </ResponsiveDialog>
      {!modeUpdate && (
        <AddButton label="Tambah penyewa" onClick={handleButtonClick} />
      )}
    </>
  );
};

export default TenantForm;
