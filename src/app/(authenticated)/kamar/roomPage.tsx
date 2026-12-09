import { DataTable } from "@/components/datatables/data-table";
import { columns } from "./column";
import { api, HydrateClient } from "@/trpc/server";
import { RoomAddMenu } from "./roomAddMenu";
import { RoomEditor } from "./roomEditor";

export default async function RoomPage({
  autoOpenBulk = false,
}: {
  autoOpenBulk?: boolean;
}) {
  const data = await api.room.list();
  void api.room.list.prefetch();
  const buildings = [
    ...new Set(
      (data ?? []).map((room) => room.apartments?.name).filter(Boolean),
    ),
  ].sort() as string[];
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
          filters={[
            {
              id: "status",
              label: "Status",
              options: [
                { value: "available", label: "Kosong" },
                { value: "occupied", label: "Terisi" },
                { value: "maintenance", label: "Perawatan" },
              ],
            },
            {
              id: "apartments_name",
              label: "Bangunan",
              options: buildings.map((name) => ({ value: name, label: name })),
            },
          ]}
          data={data ?? []}
          Editor={RoomEditor}
        >
          <RoomAddMenu autoOpenBulk={autoOpenBulk} />
        </DataTable>
      </div>
    </HydrateClient>
  );
}
