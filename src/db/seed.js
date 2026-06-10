import dotenv from 'dotenv';
dotenv.config({ path: '.env' });

import { db } from './index.js';
import { trips, itineraryDays, inclusions, users } from './schema.js';
import { mockTrips } from '../app/data.js';
import bcrypt from 'bcryptjs';

async function seed() {
  console.log('Seeding database...');

  try {
    // 1. Clear existing data to prevent duplicate keys or foreign key violations on multiple runs
    await db.delete(inclusions);
    await db.delete(itineraryDays);
    await db.delete(trips);
    await db.delete(users);

    console.log('Cleared existing data.');

    // 2. Seed Admin User
    const hashedPassword = await bcrypt.hash('admin123', 10);
    const [adminUser] = await db.insert(users).values({
      email: 'admin@jogjaadventure.com',
      password: hashedPassword,
      role: 'ADMIN',
    }).returning();
    console.log('Seeded admin user:', adminUser.email);

    // 3. Seed Trips, Itineraries, and Inclusions
    for (const mockTrip of mockTrips) {
      // Insert trip (let serial id auto-increment, it will naturally start at 1, 2, 3)
      const [insertedTrip] = await db.insert(trips).values({
        title: mockTrip.title,
        description: mockTrip.description,
        category: mockTrip.category,
        price: mockTrip.price.toString(), // Decimal column expects string
        maxCapacity: mockTrip.maxCapacity,
        remainingSlots: mockTrip.remainingSlots,
        startDate: new Date(mockTrip.startDate),
        endDate: new Date(mockTrip.endDate),
        bannerImage: mockTrip.bannerImage,
      }).returning();

      console.log(`Seeded trip: ${insertedTrip.title} (ID: ${insertedTrip.id})`);

      // Insert itineraries
      if (mockTrip.itineraries && mockTrip.itineraries.length > 0) {
        const itinerariesToInsert = mockTrip.itineraries.map((itinerary) => ({
          tripId: insertedTrip.id,
          dayNumber: itinerary.dayNumber,
          title: itinerary.title,
          activities: itinerary.activities,
        }));
        await db.insert(itineraryDays).values(itinerariesToInsert);
        console.log(`Seeded ${itinerariesToInsert.length} itineraries for trip ID ${insertedTrip.id}`);
      }

      // Insert inclusions
      if (mockTrip.inclusions && mockTrip.inclusions.length > 0) {
        const inclusionsToInsert = mockTrip.inclusions.map((inc) => ({
          tripId: insertedTrip.id,
          item: inc.item,
          isExclusion: inc.isExclusion,
        }));
        await db.insert(inclusions).values(inclusionsToInsert);
        console.log(`Seeded ${inclusionsToInsert.length} inclusions/exclusions for trip ID ${insertedTrip.id}`);
      }
    }

    console.log('Seeding completed successfully!');
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  } finally {
    process.exit(0);
  }
}

seed();
