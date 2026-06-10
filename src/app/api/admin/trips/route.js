import { db } from '@/db/index.js';
import { trips, itineraryDays, inclusions } from '@/db/schema.js';
import { tripSchema } from '@/lib/validations.js';
import { isAdmin } from '@/lib/auth-helpers.js';
import { NextResponse } from 'next/server';

// GET all trips (including soft-deleted) for Admin panel
export async function GET() {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const allTrips = await db.query.trips.findMany({
      with: {
        itineraryDays: true,
        inclusions: true,
      },
    });

    const serializedTrips = allTrips.map((trip) => ({
      id: trip.id,
      title: trip.title,
      description: trip.description,
      category: trip.category,
      price: parseFloat(trip.price),
      maxCapacity: trip.maxCapacity,
      remainingSlots: trip.remainingSlots,
      startDate: trip.startDate.toISOString(),
      endDate: trip.endDate.toISOString(),
      bannerImage: trip.bannerImage,
      deletedAt: trip.deletedAt ? trip.deletedAt.toISOString() : null,
      createdAt: trip.createdAt.toISOString(),
      updatedAt: trip.updatedAt.toISOString(),
      itineraries: (trip.itineraryDays || []).sort((a, b) => a.dayNumber - b.dayNumber),
      inclusions: trip.inclusions || [],
    }));

    // Sort by id descending
    serializedTrips.sort((a, b) => b.id - a.id);

    return NextResponse.json(serializedTrips);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal memuat daftar trip' },
      { status: 500 }
    );
  }
}

// POST create a new trip
export async function POST(request) {
  const isAuthorized = await isAdmin();
  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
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

    const result = await db.transaction(async (tx) => {
      // 1. Insert Trip
      const [insertedTrip] = await tx
        .insert(trips)
        .values({
          title,
          description,
          category,
          price: price.toString(),
          maxCapacity,
          remainingSlots: maxCapacity, // Initially full capacity
          startDate,
          endDate,
          bannerImage,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        .returning();

      // 2. Insert itineraries
      let savedItineraries = [];
      if (incomingItineraries.length > 0) {
        const mappedItineraries = incomingItineraries.map((it, index) => ({
          tripId: insertedTrip.id,
          dayNumber: it.dayNumber || (index + 1),
          title: it.title || `Hari ${index + 1}`,
          activities: it.activities || '',
        }));

        savedItineraries = await tx
          .insert(itineraryDays)
          .values(mappedItineraries)
          .returning();
      }

      // 3. Insert inclusions
      let savedInclusions = [];
      if (incomingInclusions.length > 0) {
        const mappedInclusions = incomingInclusions.map((inc) => ({
          tripId: insertedTrip.id,
          item: inc.item || '',
          isExclusion: !!inc.isExclusion,
        }));

        savedInclusions = await tx
          .insert(inclusions)
          .values(mappedInclusions)
          .returning();
      }

      return {
        ...insertedTrip,
        price: parseFloat(insertedTrip.price),
        itineraries: savedItineraries.sort((a, b) => a.dayNumber - b.dayNumber),
        inclusions: savedInclusions,
      };
    });

    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      { error: error.message || 'Gagal menyimpan trip baru' },
      { status: 500 }
    );
  }
}
