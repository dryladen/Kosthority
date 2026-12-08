import { redirect } from "next/navigation";

// Leftover starter-template page. Auth is enforced by proxy.ts; send users to the app.
export default function ProtectedPage() {
  redirect("/beranda");
}
