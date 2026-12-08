import { eq } from "drizzle-orm";
import { db } from "@/db";
import { houses, rentals } from "@/db/schema";

/**
 * Utility function to sync room status based on active rentals
 * This can be called periodically or when needed to ensure data consistency
 */
export async function syncRoomStatus() {
  try {
    const rooms = await db
      .select({ id: houses.id, status: houses.status })
      .from(houses);

    const activeRentals = await db
      .select({ house_id: rentals.house_id })
      .from(rentals)
      .where(eq(rentals.status, "active"));

    const activeRoomIds = new Set(activeRentals.map((rental) => rental.house_id));

    for (const room of rooms) {
      const shouldBeOccupied = activeRoomIds.has(room.id);
      const currentlyOccupied = room.status === "occupied";
      const isMaintenance = room.status === "maintenance";

      if (!isMaintenance && shouldBeOccupied !== currentlyOccupied) {
        const newStatus = shouldBeOccupied ? "occupied" : "available";
        await db
          .update(houses)
          .set({ status: newStatus })
          .where(eq(houses.id, room.id));
      }
    }

    return { success: true, message: "Room statuses synced successfully" };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
