import { z } from 'zod';

export const userSchema = z.object({
  email: z.string().email('Format email tidak valid').min(1, 'Email wajib diisi'),
  password: z.string().min(6, 'Password minimal 6 karakter'),
  role: z.enum(['ADMIN', 'USER']).default('USER'),
});

export const tripSchema = z.object({
  title: z.string().min(3, 'Judul minimal 3 karakter').max(255, 'Judul maksimal 255 karakter'),
  description: z.string().min(1, 'Deskripsi wajib diisi'),
  category: z.string().min(1, 'Kategori wajib diisi'),
  price: z.preprocess(
    (val) => (typeof val === 'string' ? parseFloat(val) : val),
    z.number().positive('Harga harus bernilai positif')
  ),
  maxCapacity: z.number().int().positive('Kapasitas maksimal harus bernilai positif'),
  remainingSlots: z.number().int().nonnegative('Sisa slot tidak boleh negatif'),
  startDate: z.preprocess((val) => new Date(val), z.date({ required_error: 'Tanggal mulai wajib diisi' })),
  endDate: z.preprocess((val) => new Date(val), z.date({ required_error: 'Tanggal selesai wajib diisi' })),
  bannerImage: z.string().min(1, 'Gambar banner wajib diisi'),
});

export const itineraryDaySchema = z.object({
  dayNumber: z.number().int().positive('Nomor hari harus positif'),
  title: z.string().min(1, 'Judul itinerary wajib diisi'),
  activities: z.string().min(1, 'Aktivitas wajib diisi'),
});

export const inclusionSchema = z.object({
  item: z.string().min(1, 'Item fasilitas wajib diisi'),
  isExclusion: z.boolean().default(false),
});

export const bookingSchema = z.object({
  tripId: z.number().int().positive('ID Trip tidak valid'),
  bookingCode: z.string().min(1, 'Kode booking wajib diisi').optional(),
  customerName: z.string().min(2, 'Nama minimal 2 karakter').max(255, 'Nama maksimal 255 karakter'),
  customerEmail: z.string().email('Format email tidak valid').min(1, 'Email wajib diisi'),
  customerPhone: z.string()
    .min(9, 'Nomor HP minimal 9 karakter')
    .max(20, 'Nomor HP maksimal 20 karakter')
    .regex(/^[0-9+\-\s]+$/, 'Format nomor HP tidak valid'),
  ticketQuantity: z.number().int().min(1, 'Jumlah tiket minimal 1 tiket'),
  totalPrice: z.preprocess(
    (val) => (typeof val === 'string' ? parseFloat(val) : val),
    z.number().positive('Total harga harus bernilai positif')
  ),
  paymentStatus: z.enum(['PENDING', 'PAID', 'CANCELLED']).default('PENDING'),
});
