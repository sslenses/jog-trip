# Product Requirements Document (PRD): Jogja Open Trip Platform ("JogjaAdventure")

## 1. Overview & Objectives
**JogjaAdventure** adalah sistem informasi dan pemesanan open trip berbasis web untuk destinasi wisata di Yogyakarta. Aplikasi ini menggunakan arsitektur modern berbasis Next.js, Radix UI Primitives, Drizzle ORM, dan PostgreSQL untuk memberikan pengalaman pengguna yang sangat responsif, memiliki performa rendering optimal (SEO-friendly), aksesibilitas tinggi (a11y), dan manajemen database relasional yang handal.

Desain UI/UX mengikuti standar profesional dari **UI/UX Pro Max**:
- **Design Pattern**: Storytelling-Driven + Hero.
- **Style**: Motion-Driven (smooth transitions, animations, microinteractions).
- **Typography**: Poppins (Heading) dan Open Sans (Body).
- **Color Palette (Sky Blue + Adventure Orange)**:
  - Primary: `#0EA5E9` (Sky-500)
  - Secondary: `#38BDF8` (Sky-400)
  - CTA/Accent: `#F97316` (Orange-500)
  - Background: `#F0F9FF` (Sky-50)
  - Text: `#0C4A6E` (Sky-900)

---

## 2. System Architecture & Diagram

### 2.1. System Overview
Aplikasi ini dideploy menggunakan Docker Compose yang bersifat *self-contained*. Layanan Next.js berjalan di dalam kontainer sendiri dan terhubung ke kontainer database PostgreSQL (`jogja_trip_db`). Sistem juga mengintegrasikan layanan pihak ketiga untuk fungsionalitas lanjutan.

```mermaid
graph TD
    Client[Browser Client] <-->|HTTP / JSON / HTML| NextJS[Next.js App Router Container]
    NextJS <-->|Drizzle ORM| Postgres[PostgreSQL (jogja_trip_db)]
    NextJS <-->|Auth.js| Auth[Authentication Provider]
    NextJS <-->|UploadThing/Cloudinary| Storage[Image Cloud Storage]
    NextJS <-->|Resend| Email[Email Service]
```

### 2.2. Entity-Relationship Diagram (ERD)
Sistem menggunakan skema relasional di PostgreSQL. Implementasi *Soft Delete* digunakan pada tabel Trip untuk menjaga integritas data riwayat booking.

```mermaid
erDiagram
    TRIP {
        Int id PK
        String title
        String description
        String category
        Decimal price
        Int maxCapacity
        Int remainingSlots
        DateTime startDate
        DateTime endDate
        String bannerImage
        DateTime createdAt
        DateTime updatedAt
        DateTime deletedAt
    }
    ITINERARY_DAY {
        Int id PK
        Int tripId FK
        Int dayNumber
        String title
        Text activities
    }
    INCLUSION {
        Int id PK
        Int tripId FK
        String item
        Boolean isExclusion
    }
    BOOKING {
        Int id PK
        Int tripId FK
        String bookingCode UK
        String customerName
        String customerEmail
        String customerPhone
        Int ticketQuantity
        Decimal totalPrice
        String paymentStatus
        DateTime createdAt
        DateTime updatedAt
    }
    USER {
        Int id PK
        String email UK
        String password
        String role
    }
    TRIP ||--o{ ITINERARY_DAY : "has"
    TRIP ||--o{ INCLUSION : "has"
    TRIP ||--o{ BOOKING : "receives"
```

---

## 3. Database Schema & Validation

### 3.1. Drizzle Specification (`src/db/schema.js`)

```javascript
import { pgTable, serial, text, varchar, decimal, integer, timestamp, boolean, pgEnum } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

export const paymentStatusEnum = pgEnum('payment_status', ['PENDING', 'PAID', 'CANCELLED']);
export const userRoleEnum = pgEnum('user_role', ['ADMIN', 'USER']);

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: text('password').notNull(),
  role: userRoleEnum('role').default('USER').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const trips = pgTable('trips', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description').notNull(),
  category: varchar('category', { length: 100 }).notNull(),
  price: decimal('price', { precision: 12, scale: 2 }).notNull(),
  maxCapacity: integer('max_capacity').notNull(),
  remainingSlots: integer('remaining_slots').notNull(),
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date').notNull(),
  bannerImage: text('banner_image').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  deletedAt: timestamp('deleted_at'), // Soft Delete
});

export const itineraryDays = pgTable('itinerary_days', {
  id: serial('id').primaryKey(),
  tripId: integer('trip_id').references(() => trips.id, { onDelete: 'cascade' }).notNull(),
  dayNumber: integer('day_number').notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  activities: text('activities').notNull(),
});

export const inclusions = pgTable('inclusions', {
  id: serial('id').primaryKey(),
  tripId: integer('trip_id').references(() => trips.id, { onDelete: 'cascade' }).notNull(),
  item: varchar('item', { length: 255 }).notNull(),
  isExclusion: boolean('is_exclusion').default(false).notNull(),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  tripId: integer('trip_id').references(() => trips.id).notNull(),
  bookingCode: varchar('booking_code', { length: 50 }).unique().notNull(),
  customerName: varchar('customer_name', { length: 255 }).notNull(),
  customerEmail: varchar('customer_email', { length: 255 }).notNull(),
  customerPhone: varchar('customer_phone', { length: 20 }).notNull(),
  ticketQuantity: integer('ticket_quantity').notNull(),
  totalPrice: decimal('total_price', { precision: 12, scale: 2 }).notNull(),
  paymentStatus: paymentStatusEnum('payment_status').default('PENDING').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});
```

### 3.2. Validation Layer (Zod)
Semua input dari user dan API request wajib divalidasi menggunakan **Zod Schema** untuk menjamin tipe data dan integritas sebelum masuk ke database.

---

## 4. System Use Cases & Detailed Workflows

### 4.1. [Use Case 01] Browse & Search Trips (Public)
- **Aktor**: Pengunjung Website (User)
- **Deskripsi**: Menelusuri paket open trip yang tersedia, memfilter berdasarkan kategori, dan mencari berdasarkan nama destinasi.
- **Alur Kerja**:
  1. Pengguna membuka landing page utama.
  2. Next.js melakukan Server-Side Rendering untuk memuat data awal trip dari database PostgreSQL menggunakan query Drizzle.
  3. Client-side state menangani interaksi input teks pencarian dan filter tombol kategori (Heritage, Nature, Adventure).
  4. Kartu trip menampilkan info krusial: Gambar destinasi, judul, tanggal, sisa slot kursi, rating visual, dan tombol "Lihat Detail".
  5. Sisa slot kursi diubah secara dinamis menjadi warna merah jika $\le 3$ kursi untuk memicu FOMO (Fear of Missing Out).

### 4.2. [Use Case 02] View Trip Details (Public)
- **Aktor**: Pengunjung Website (User)
- **Deskripsi**: Melihat detail itinerary harian serta daftar fasilitas berbayar (include/exclude) sebelum memutuskan untuk memesan.
- **Alur Kerja**:
  1. Pengguna mengklik tombol "Lihat Detail" pada kartu open trip.
  2. Dialog Modal (**Radix Dialog Primitives**) terbuka dengan efek transisi pudar/blur (backdrop-filter) yang mulus.
  3. Di dalam dialog modal, konten dibagi menggunakan **Radix Tabs Primitives**:
     - **Tab 1: Ringkasan & Harga**: Berisi deskripsi, harga per orang, tanggal, kapasitas, dan sisa slot.
     - **Tab 2: Itinerary**: Rincian hari demi hari (Day 1, Day 2, dst) disajikan dalam visualisasi timeline/accordion vertical.
     - **Tab 3: Fasilitas**: Pemisahan jelas antara "Inclusions" (ikon centang hijau) dan "Exclusions" (ikon silang merah).
  4. Tombol "Pesan Sekarang" berada di bagian bawah dialog modal untuk mengarahkan pengguna ke alur pengisian form.

### 4.3. [Use Case 03] Book Open Trip & Concurrency Control
- **Aktor**: Pelanggan (User)
- **Deskripsi**: Melakukan pemesanan kursi open trip untuk jumlah peserta tertentu dengan kalkulasi harga instan dan validasi kuota.
- **Alur Kerja**:
  1. Pengguna mengklik "Pesan Sekarang" dan diarahkan ke formulir pemesanan.
  2. Pengguna mengisi nama, email, nomor HP, dan jumlah kursi (ticketQuantity).
  3. Sistem memvalidasi secara *real-time* di client-side:
     - Validasi **Zod Schema** untuk format email dan nomor HP.
     - Jumlah kursi harus $\ge 1$ dan tidak boleh melebihi sisa slot.
  4. Total harga dihitung otomatis: $\text{ticketQuantity} \times \text{trip.price}$.
  5. Pengguna menekan tombol "Bayar Sekarang". Permintaan POST dikirim ke `/api/bookings`.
  6. **Concurrency Control**: Drizzle Transaction dengan `FOR UPDATE`.
  7. **Email Notification**: Setelah booking berhasil dibuat (PENDING), sistem mengirim email detail instruksi pembayaran via **Resend**.

### 4.4. [Use Case 04] QRIS Payment & E-Ticket
- **Aktor**: Pelanggan (User)
- **Deskripsi**: Melakukan simulasi pembayaran dan menerima e-tiket digital via email.
- **Alur Kerja**:
  1. Pengguna masuk ke halaman Detail Invoice Pemesanan.
  2. Klik tombol "Simulasi Bayar Instan".
  3. API PATCH dikirim ke `/api/bookings/[id]` mengubah status menjadi `PAID`.
  4. **Email Ticket**: Sistem mengirim E-Tiket (QR Code) ke email pelanggan menggunakan **Resend**.

### 4.5. [Use Case 05] Admin Dashboard (Protected)
- **Aktor**: Administrator
- **Security**: Dilindungi oleh **Auth.js** (Middleware session check).
- **Features**:
  - **Dashboard Analytics**: Total pendapatan, total transaksi, dan okupansi trip.
  - **Image Upload**: Upload gambar banner trip menggunakan **UploadThing** atau **Cloudinary**.
  - **Soft Delete Trip**: Menghapus trip tidak akan menghapus data permanen agar booking history tetap valid.
  - **CRUD Operations**: Management trip, itinerary, dan inclusions.

---

## 5. Security & Infrastructure

### 5.1. Authentication (Auth.js)
Menggunakan Auth.js untuk manajemen sesi admin dengan strategi JWT. Login menggunakan Email/Password (bcrypt hashing).

### 5.2. Image Handling
Gambar tidak disimpan di database/server lokal. Menggunakan **UploadThing** atau **Cloudinary** untuk manajemen aset gambar yang scalable.

### 5.3. Transactional Emails
Menggunakan **Resend** dengan template email berbasis React (**React Email**) untuk mengirim:
- Konfirmasi Booking.
- E-Tiket Digital (QR Code).
- Notifikasi Pembatalan.

---

## 6. Docker & Deployment
Aplikasi dideploy menggunakan Docker Compose dengan layanan:
1. `web`: Next.js App.
2. `db`: PostgreSQL.

---

## 7. Edge Cases & Concurrency Management
1. **Double Booking**: Drizzle Transaction + `FOR UPDATE`.
2. **Expired Payment**: Auto-cancel via cron job atau manual admin action (mengembalikan slot kursi).
3. **Data Integrity**: Soft deletes pada Trip mencegah error pada tabel Booking yang berelasi.
4. **Input Sanitization**: Zod validation pada semua endpoint API.
