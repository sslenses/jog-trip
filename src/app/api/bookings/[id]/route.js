import { db } from '../../../../db/index.js';
import { bookings, trips } from '../../../../db/schema.js';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

export async function PATCH(request, { params }) {
  try {
    // Next.js 15+ requirement: dynamic params is a Promise and must be awaited
    const { id } = await params;

    // Check if the id passed is numeric (database serial id) or string (booking code)
    const isNumericId = /^\d+$/.test(id);
    const condition = isNumericId
      ? eq(bookings.id, parseInt(id, 10))
      : eq(bookings.bookingCode, id);

    // Parse options from body (defaults to PAID status)
    const body = await request.json().catch(() => ({}));
    const newStatus = body.paymentStatus || 'PAID';

    if (newStatus !== 'PAID' && newStatus !== 'CANCELLED') {
      return NextResponse.json(
        { error: 'Status pembayaran tidak valid' },
        { status: 400 }
      );
    }

    // Update inside a database transaction to ensure atomic slots restoration if cancelled
    const result = await db.transaction(async (tx) => {
      // 1. Fetch booking
      const [booking] = await tx
        .select()
        .from(bookings)
        .where(condition)
        .limit(1);

      if (!booking) {
        throw new Error('Pemesanan tidak ditemukan');
      }

      // If status is already matching, return it
      if (booking.paymentStatus === newStatus) {
        return booking;
      }

      // 2. If transitioning to CANCELLED, restore trip slots atomically
      if (newStatus === 'CANCELLED') {
        const [trip] = await tx
          .select()
          .from(trips)
          .where(eq(trips.id, booking.tripId))
          .for('update');

        if (trip) {
          await tx
            .update(trips)
            .set({
              remainingSlots: Math.min(trip.maxCapacity, trip.remainingSlots + booking.ticketQuantity),
              updatedAt: new Date(),
            })
            .where(eq(trips.id, booking.tripId));
        }
      }

      // 3. Update status
      const [updatedBooking] = await tx
        .update(bookings)
        .set({
          paymentStatus: newStatus,
          updatedAt: new Date(),
        })
        .where(condition)
        .returning();

      return updatedBooking;
    });

    return NextResponse.json({
      id: result.id,
      bookingCode: result.bookingCode,
      tripId: result.tripId,
      customerName: result.customerName,
      customerEmail: result.customerEmail,
      customerPhone: result.customerPhone,
      ticketQuantity: result.ticketQuantity,
      totalPrice: parseFloat(result.totalPrice),
      paymentStatus: result.paymentStatus,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal memproses perubahan status booking' },
      { status: 500 }
    );
  }
}
