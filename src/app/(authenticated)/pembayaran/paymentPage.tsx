import { DataTable } from "@/components/datatables/data-table";
import { columns } from "./column";
import { api, HydrateClient } from "@/trpc/server";
import PaymentForm from "./paymentForm";

interface PaymentPageProps {
  preSelectedRentalId?: string;
  autoOpen?: boolean;
}

export default async function PaymentPage({ preSelectedRentalId, autoOpen }: PaymentPageProps) {
  const data = await api.payment.list();
  void api.payment.list.prefetch();
  
  return (
    <HydrateClient>
      <div className="space-y-4">
        <DataTable
          title="Riwayat pembayaran"
          tabs={[
            { label: "Tagihan", href: "/laporan" },
            { label: "Riwayat pembayaran", href: "/pembayaran" },
          ]}
          search="tenantName"
          columns={columns}
          data={data ?? []}
        >
          <PaymentForm 
            title="Catat Pembayaran" 
            description="Catat pembayaran dari penyewa"
            modeUpdate={false}
            preSelectedRentalId={preSelectedRentalId}
            autoOpen={autoOpen}
          />
        </DataTable>
      </div>
    </HydrateClient>
  );
}
