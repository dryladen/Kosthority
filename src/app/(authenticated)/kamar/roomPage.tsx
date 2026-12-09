import { DataTable } from "@/components/datatables/data-table";
import { columns } from "./column";
import { api, HydrateClient } from "@/trpc/server";
import { RoomAddMenu } from "./roomAddMenu";

export default async function RoomPage({ autoOpenBulk = false }: { autoOpenBulk?: boolean }) {
  const data = await api.room.list();
  void api.room.list.prefetch();
  return (
    <HydrateClient>
      <div className="space-y-4">
        <DataTable
          title="Kamar"
          tabs={[
            { label: "Kamar", href: "/kamar" },
            { label: "Penghuni", href: "/penghuni" },
          ]}
          columns={columns}
          data={data ?? []}
        >
          <RoomAddMenu autoOpenBulk={autoOpenBulk} />
        </DataTable>
      </div>
    </HydrateClient>
  );
}
