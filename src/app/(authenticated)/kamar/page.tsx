import RoomPage from './roomPage'

// Menambahkan force-dynamic untuk memastikan SSR
export const dynamic = 'force-dynamic';
export const revalidate = 0; // Disable static generation untuk real-time data

// `?massal=1` opens the "buat banyak kamar" form straight away (used by the first-run checklist on Beranda).
export default async function page({
  searchParams,
}: {
  searchParams: Promise<{ massal?: string }>;
}) {
  const { massal } = await searchParams;
  return <RoomPage autoOpenBulk={massal === "1"} />
}
