import { DataTable } from "@/components/datatables/data-table";
import { columns } from "./column";
import { api, HydrateClient } from "@/trpc/server";
import ApartmentForm from "./apartmentForm";

export default async function ApartmentPage() {
  const data = await api.apartment.list();
  void api.apartment.list.prefetch();
  return (
    <HydrateClient>
      <div className="space-y-4">
        <DataTable
          title="Bangunan"
          columns={columns}
          data={data ?? []}
          rowLink={{ base: "/bangunan" }}
        >
          <ApartmentForm 
            title="Tambah Data" 
            description="Tambahkan bangunan baru"
            modeUpdate={false} 
          />
        </DataTable>
      </div>
    </HydrateClient>
  );
}
