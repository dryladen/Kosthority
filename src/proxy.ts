import { auth } from "@/lib/auth/server";

export default auth.middleware({
  loginUrl: "/sign-in",
});

export const config = {
  matcher: [
    "/bangunan/:path*",
    "/beranda/:path*",
    "/catatan/:path*",
    "/kamar/:path*",
    "/keuangan/:path*",
    "/laporan/:path*",
    "/pembayaran/:path*",
    "/pengeluaran/:path*",
    "/penghuni/:path*",
    "/penyewa/:path*",
    "/protected/:path*",
  ],
};
