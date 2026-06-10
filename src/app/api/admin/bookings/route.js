import { db } from '@/db/index.js';
import { bookings } from '@/db/schema.js';
import { isAdmin } from '@/lib/auth-helpers.js';
import { NextResponse } from 'next/server';
import { desc } from 'drizzle-orm';

export async function GET() {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const list = await db.query.bookings.findMany({
      with: {
        trip: true,
      },
      orderBy: [desc(bookings.createdAt)],
    });

    const serializedBookings = list.map((b) => ({
      id: b.id,
      bookingCode: b.bookingCode,
      tripId: b.tripId,
      tripTitle: b.trip?.title || 'Trip Tidak Diketahui',
      tripImage: b.trip?.bannerImage || '/images/sunset.png',
      tripStartDate: b.trip?.startDate ? b.trip.startDate.toISOString() : null,
      customerName: b.customerName,
      customerEmail: b.customerEmail,
      customerPhone: b.customerPhone,
      ticketQuantity: b.ticketQuantity,
      totalPrice: parseFloat(b.totalPrice),
      paymentStatus: b.paymentStatus,
      createdAt: b.createdAt.toISOString(),
      updatedAt: b.updatedAt.toISOString(),
    }));

    return NextResponse.json(serializedBookings);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal memuat daftar booking' },
      { status: 500 }
    );
  }
}
