import { db } from '../db/index.js';
import { trips } from '../db/schema.js';
import { isNull } from 'drizzle-orm';
import TripExplorer from './components/TripExplorer.js';

// Force dynamic rendering to ensure SSR matches actual DB status on request
export const dynamic = 'force-dynamic';

export default async function Home() {
  // Query trips that are not soft-deleted, along with itineraries and inclusions
  const dbTrips = await db.query.trips.findMany({
    where: isNull(trips.deletedAt),
    with: {
      itineraryDays: true,
      inclusions: true,
    },
  });

  // Serialize price decimal to float and format date fields to ISO string format
  const serializedTrips = dbTrips.map((trip) => ({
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
    itineraries: (trip.itineraryDays || []).sort((a, b) => a.dayNumber - b.dayNumber),
    inclusions: trip.inclusions || [],
  }));

  return <TripExplorer initialTrips={serializedTrips} />;
}
