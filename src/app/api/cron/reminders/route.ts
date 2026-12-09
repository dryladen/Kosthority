import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import * as webpush from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { todayJakarta } from "@/lib/dates";
import { buildReminder, type ReminderItem } from "@/lib/reminders";
import { getPaymentStatus } from "@/server/payment-status";

// ADR 0015: Vercel Cron calls this once a day (vercel.json). It is outside the login proxy on purpose, so it is
// protected by CRON_SECRET, which Vercel sends as `Authorization: Bearer <secret>`.
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET belum diatur." },
      { status: 500 },
    );
  }
  if (request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Tidak diizinkan." }, { status: 401 });
  }

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    return NextResponse.json(
      { error: "Kunci VAPID belum diatur." },
      { status: 500 },
    );
  }
  // The subject is sent to the push services, so it is a site URL by default, never a personal address.
  const subject =
    process.env.VAPID_SUBJECT ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://kosthority.vercel.app");
  webpush.setVapidDetails(subject, publicKey, privateKey);

  const today = todayJakarta();
  const status = await getPaymentStatus(db);
  // A running promise to pay silences the reminder until its review date (ADR 0016).
  const items: ReminderItem[] = status
    .filter((r) => !r.promise || r.promise.review_on <= today)
    .map((r) => ({
      name: r.rental.tenants.name,
      status: r.status,
      outstanding: r.outstanding,
      lateDays: r.lateDays,
      dueToday: r.arrears.months.some(
        (m) => m.dueDate === today && m.paid < m.due,
      ),
    }));

  const reminder = buildReminder(items);
  if (!reminder) {
    return NextResponse.json({
      sent: 0,
      skipped: "Tidak ada tagihan yang perlu diingatkan.",
    });
  }

  const subscriptions = await db.select().from(pushSubscriptions);
  const payload = JSON.stringify(reminder);

  let sent = 0;
  let removed = 0;
  let failed = 0;
  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload,
          { TTL: 60 * 60 * 12 },
        );
        sent += 1;
      } catch (error) {
        const code = (error as { statusCode?: number }).statusCode;
        // 404/410: the device unsubscribed or the app was removed. Forget it.
        if (code === 404 || code === 410) {
          await db
            .delete(pushSubscriptions)
            .where(eq(pushSubscriptions.id, sub.id));
          removed += 1;
        } else {
          failed += 1;
          console.error("Push gagal dikirim", code);
        }
      }
    }),
  );

  return NextResponse.json({
    sent,
    removed,
    failed,
    devices: subscriptions.length,
  });
}
