import { db } from '@/db/index.js';
import { bookings, trips } from '@/db/schema.js';
import { isNull } from 'drizzle-orm';
import { isAdmin } from '@/lib/auth-helpers.js';
import { NextResponse } from 'next/server';

export async function GET() {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // 1. Get all bookings to calculate stats
    const allBookings = await db.select().from(bookings);

    const paidBookings = allBookings.filter((b) => b.paymentStatus === 'PAID');
    const totalRevenue = paidBookings.reduce((sum, b) => sum + parseFloat(b.totalPrice || '0'), 0);
    const totalTicketsSold = paidBookings.reduce((sum, b) => sum + b.ticketQuantity, 0);

    const statusCounts = {
      PENDING: allBookings.filter((b) => b.paymentStatus === 'PENDING').length,
      PAID: paidBookings.length,
      CANCELLED: allBookings.filter((b) => b.paymentStatus === 'CANCELLED').length,
    };

    // 2. Get active trips to calculate occupancy
    const activeTrips = await db
      .select()
      .from(trips)
      .where(isNull(trips.deletedAt));

    const tripOccupancy = activeTrips.map((trip) => {
      const bookedSlots = trip.maxCapacity - trip.remainingSlots;
      const occupancyRate = trip.maxCapacity > 0 ? (bookedSlots / trip.maxCapacity) * 100 : 0;
      return {
        id: trip.id,
        title: trip.title,
        category: trip.category,
        maxCapacity: trip.maxCapacity,
        remainingSlots: trip.remainingSlots,
        bookedSlots,
        occupancyRate: Math.round(occupancyRate * 10) / 10,
      };
    });

    return NextResponse.json({
      totalRevenue,
      totalTicketsSold,
      totalBookings: allBookings.length,
      activeTripsCount: activeTrips.length,
      statusCounts,
      tripOccupancy,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal mengambil data analitik' },
      { status: 500 }
    );
  }
}
