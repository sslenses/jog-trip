import { db } from '@/db/index.js';
import { trips, itineraryDays, inclusions } from '@/db/schema.js';
import { tripSchema } from '@/lib/validations.js';
import { eq } from 'drizzle-orm';
import { isAdmin } from '@/lib/auth-helpers.js';
import { NextResponse } from 'next/server';

// PUT update an existing trip
export async function PUT(request, { params }) {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const tripId = parseInt(id, 10);

    if (isNaN(tripId)) {
      return NextResponse.json({ error: 'ID Trip tidak valid' }, { status: 400 });
    }

    const body = await request.json();

    // Validate request body basic fields
    const parsed = tripSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validasi input gagal', details: parsed.error.issues },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      category,
      price,
      maxCapacity,
      startDate,
      endDate,
      bannerImage,
    } = parsed.data;

    // Optional arrays for itineraries and inclusions
    const incomingItineraries = body.itineraries || [];
    const incomingInclusions = body.inclusions || [];

    // Get original trip details
    const [existingTrip] = await db
      .select()
      .from(trips)
      .where(eq(trips.id, tripId))
      .limit(1);

    if (!existingTrip) {
      return NextResponse.json({ error: 'Paket trip tidak ditemukan' }, { status: 404 });
    }

    const result = await db.transaction(async (tx) => {
      // 1. Calculate new remainingSlots based on capacity change
      const bookedSlots = existingTrip.maxCapacity - existingTrip.remainingSlots;
      const computedRemainingSlots = Math.max(0, maxCapacity - bookedSlots);

      // 2. Update trip row
      const [updatedTrip] = await tx
        .update(trips)
        .set({
          title,
          description,
          category,
          price: price.toString(),
          maxCapacity,
          remainingSlots: computedRemainingSlots,
          startDate,
          endDate,
          bannerImage,
          updatedAt: new Date(),
        })
        .where(eq(trips.id, tripId))
        .returning();

      // 3. Delete existing itineraries and inclusions
      await tx.delete(itineraryDays).where(eq(itineraryDays.tripId, tripId));
      await tx.delete(inclusions).where(eq(inclusions.tripId, tripId));

      // 4. Insert new itineraries
      let savedItineraries = [];
      if (incomingItineraries.length > 0) {
        const mappedItineraries = incomingItineraries.map((it, index) => ({
          tripId,
          dayNumber: it.dayNumber || (index + 1),
          title: it.title || `Hari ${index + 1}`,
          activities: it.activities || '',
        }));

        savedItineraries = await tx
          .insert(itineraryDays)
          .values(mappedItineraries)
          .returning();
      }

      // 5. Insert new inclusions
      let savedInclusions = [];
      if (incomingInclusions.length > 0) {
        const mappedInclusions = incomingInclusions.map((inc) => ({
          tripId,
          item: inc.item || '',
          isExclusion: !!inc.isExclusion,
        }));

        savedInclusions = await tx
          .insert(inclusions)
          .values(mappedInclusions)
          .returning();
      }

      return {
        ...updatedTrip,
        price: parseFloat(updatedTrip.price),
        itineraries: savedItineraries.sort((a, b) => a.dayNumber - b.dayNumber),
        inclusions: savedInclusions,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal memperbarui trip' },
      { status: 500 }
    );
  }
}

// DELETE (soft delete) a trip
export async function DELETE(request, { params }) {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const tripId = parseInt(id, 10);

    if (isNaN(tripId)) {
      return NextResponse.json({ error: 'ID Trip tidak valid' }, { status: 400 });
    }

    const [existingTrip] = await db
      .select()
      .from(trips)
      .where(eq(trips.id, tripId))
      .limit(1);

    if (!existingTrip) {
      return NextResponse.json({ error: 'Paket trip tidak ditemukan' }, { status: 404 });
    }

    // Toggle soft delete status or set it
    const newDeletedAt = existingTrip.deletedAt ? null : new Date();

    const [updatedTrip] = await db
      .update(trips)
      .set({
        deletedAt: newDeletedAt,
        updatedAt: new Date(),
      })
      .where(eq(trips.id, tripId))
      .returning();

    return NextResponse.json({
      success: true,
      id: updatedTrip.id,
      deletedAt: updatedTrip.deletedAt ? updatedTrip.deletedAt.toISOString() : null,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal menghapus trip' },
      { status: 500 }
    );
  }
}
