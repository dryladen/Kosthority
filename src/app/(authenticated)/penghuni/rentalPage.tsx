import { DataTable } from "@/components/datatables/data-table";
import { columns } from "./column";
import { api, HydrateClient } from "@/trpc/server";
import RentalForm from "./rentalForm";
import { RentalEditor } from "./rentalEditor";
import { LateFeeSettings } from "./lateFeeSettings";

export default async function RentalPage() {
  const data = await api.rental.list();
  void api.rental.list.prefetch();
  return (
    <HydrateClient>
      <div className="space-y-4">
        <DataTable
          title="Penghuni"
          tabs={[
            { label: "Kamar", href: "/kamar" },
            { label: "Penghuni", href: "/penghuni" },
          ]}
          search="tenantName"
          columns={columns}
          data={data ?? []}
          Editor={RentalEditor}
        >
          <div className="flex items-center gap-2">
            <LateFeeSettings />
            <RentalForm
              title="Tambah Penghuni"
              description="Tambahkan penghuni baru"
              modeUpdate={false}
            />
          </div>
        </DataTable>
      </div>
    </HydrateClient>
  );
}
