import { db } from '../../../db/index.js';
import { trips, bookings } from '../../../db/schema.js';
import { bookingSchema } from '../../../lib/validations.js';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

export async function POST(request) {
  try {
    const body = await request.json();

    // Validate request body against Zod schema
    const parsed = bookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validasi input gagal', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const {
      tripId,
      customerName,
      customerEmail,
      customerPhone,
      ticketQuantity,
    } = parsed.data;

    // Run within database transaction for concurrency control
    const result = await db.transaction(async (tx) => {
      // 1. SELECT FOR UPDATE to lock the selected trip row
      const [trip] = await tx
        .select()
        .from(trips)
        .where(eq(trips.id, tripId))
        .for('update');

      if (!trip) {
        throw new Error('Paket open trip tidak ditemukan');
      }

      if (trip.deletedAt) {
        throw new Error('Paket open trip ini sudah tidak aktif');
      }

      // 2. Concurrency quota verification
      if (trip.remainingSlots < ticketQuantity) {
        throw new Error(`Sisa kursi tidak mencukupi. Hanya tersedia ${trip.remainingSlots} kursi.`);
      }

      // 3. Deduct slots from remaining capacity
      await tx
        .update(trips)
        .set({
          remainingSlots: trip.remainingSlots - ticketQuantity,
          updatedAt: new Date(),
        })
        .where(eq(trips.id, tripId));

      // 4. Generate unique booking code
      const randomHex = Math.random().toString(16).substr(2, 4).toUpperCase();
      const datePrefix = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const bookingCode = `JA-${datePrefix}-${randomHex}`;

      // 5. Calculate total price and save booking
      const computedTotalPrice = parseFloat(trip.price) * ticketQuantity;
      const [booking] = await tx
        .insert(bookings)
        .values({
          tripId,
          bookingCode,
          customerName,
          customerEmail,
          customerPhone,
          ticketQuantity,
          totalPrice: computedTotalPrice.toString(),
          paymentStatus: 'PENDING',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      return {
        id: booking.id,
        bookingCode: booking.bookingCode,
        tripId: booking.tripId,
        tripTitle: trip.title,
        tripImage: trip.bannerImage,
        tripStartDate: trip.startDate,
        customerName: booking.customerName,
        customerEmail: booking.customerEmail,
        customerPhone: booking.customerPhone,
        ticketQuantity: booking.ticketQuantity,
        totalPrice: parseFloat(booking.totalPrice),
        paymentStatus: booking.paymentStatus,
        createdAt: booking.createdAt,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal memproses pemesanan' },
      { status: 400 }
    );
  }
}
