# Implementation Task Plan: JogjaAdventure

Project ini akan dibangun secara bertahap mengikuti standar **Superpowers CLI**. Setiap fitur harus divalidasi dan lolos uji coba sebelum lanjut ke tahap berikutnya.

## Phase 1: Foundation & Database Setup

### Arsitektur & Dampak Sistem
- **Database**: PostgreSQL (Docker Container) berjalan di port host `5435`.
- **ORM**: Drizzle ORM dengan driver `pg`. Drizzle Kit untuk generator migrasi.
- **Validasi**: Zod library untuk skema input user (booking, auth, trip).
- **Dependensi Baru**: `zod`, `dotenv`, `bcryptjs` (untuk hash password seed).
- **Environment**: File `.env` untuk `DATABASE_URL` lokal.

### Checklist Tugas
- [x] Setup `.env` file and install dependencies (`zod`, `dotenv`, `bcryptjs`).
- [x] Setup Docker Compose (jalankan database PostgreSQL kontainer `jogja_trip_db`).
- [x] Buat file konfigurasi Drizzle (`drizzle.config.js`) dan inisialisasi koneksi database (`src/db/index.js`).
- [x] Definisikan skema database Drizzle (`src/db/schema.js`) sesuai spesifikasi PRD.
- [x] Generate migrasi database (`npx drizzle-kit generate`) dan jalankan migrasi (`npx drizzle-kit migrate`).
- [x] Buat script seeder (`src/db/seed.js`) untuk memigrasikan `mockTrips` dan membuat user admin default, lalu jalankan.
- [x] Definisikan Zod validation schemas (`src/lib/validations.js`) untuk semua entitas database.


## Phase 2: Authentication & Security

### Arsitektur & Dampak Sistem
- **Auth Library**: Auth.js (NextAuth v5) dengan `CredentialsProvider`.
- **Database Query**: Mengambil data user dari tabel `users` menggunakan Drizzle.
- **Enkripsi**: Verifikasi hash password menggunakan `bcryptjs.compare`.
- **Sesi**: Strategi JWT untuk session token.
- **Middleware**: Proteksi route `/admin`. Jika user tidak terotentikasi sebagai `ADMIN`, redirect ke `/login`.
- **UI & Layout**: Menampilkan tombol Login/Logout dan status sesi di floating navbar.

### Checklist Tugas
- [x] Install dependensi `next-auth` versi beta (`next-auth@5.0.0-beta.25` atau versi 5 terbaru).
- [x] Buat file konfigurasi Auth.js (`src/auth.js`) dengan Credentials Provider dan callback JWT/Session untuk menyimpan data `role` user.
- [x] Buat API Route Handler untuk Auth (`src/app/api/auth/[...nextauth]/route.js`).
- [x] Implementasikan file Middleware Next.js (`src/middleware.js` atau `middleware.js`) untuk proteksi path `/admin`.
- [x] Buat Halaman Login Admin (`src/app/login/page.js`) dengan desain modern bertema Sky Blue & Adventure Orange.
- [x] Update Layout (`src/app/layout.js`) untuk mendeteksi sesi dan menampilkan tombol Login/Logout secara dinamis di floating navbar.

## Phase 3: Core Public Features (Browse & Search)

### Arsitektur & Dampak Sistem
- **Rendering**: Mengubah `src/app/page.js` menjadi Server Component (SSR) untuk memuat data open trip awal langsung dari database PostgreSQL.
- **Relational Query**: Menggunakan relasi `db.query.trips.findMany` dengan `with` untuk `itineraryDays` dan `inclusions` dari database.
- **Komponen Klien**: Membuat `src/app/components/TripExplorer.js` sebagai Client Component untuk interaktivitas filter, pencarian, dialog detail, dan form booking.
- **Pencarian & Filter**: Logika filter kategori dan kecocokan teks pencarian dipindahkan ke sisi client untuk pencarian real-time instan.
- **Radix UI Dialog & Tabs**: Dialog detail menggunakan Radix UI Primitives dengan transisi pudar/blur serta pemisahan tab info, itinerary, dan fasilitas.
- **FOMO Badge**: Badge khusus pada kartu trip yang dinamis berubah warna menjadi jingga/merah apabila sisa slot kursi $\le 3$.

### Checklist Tugas
- [x] Buat berkas Client Component baru `src/app/components/TripExplorer.js` dan pindahkan UI utama, filter, dialog Radix, dan booking flow ke sana.
- [x] Modifikasi `src/app/page.js` menjadi Server Component, ambil data trip dari database relasional PostgreSQL via Drizzle, serialisasikan harganya, lalu kirim ke `TripExplorer` sebagai prop `initialTrips`.
- [x] Implementasikan dynamic badge "FOMO" di kartu trip apabila slot kursi tersisa $\le 3$.
- [x] Pastikan integrasi pencarian, kategori filter, dan dialog detail (Radix Tabs & Dialog) berfungsi dengan data real dari server.

## Phase 4: Booking System & Concurrency Control

### Arsitektur & Dampak Sistem
- **API endpoints**:
  - `POST /api/bookings`: Membuat booking baru, memvalidasi input dengan Zod, dan mengurangkan kuota dengan `FOR UPDATE` lock.
  - `PATCH /api/bookings/[id]`: Mengubah status pembayaran booking menjadi `PAID` (simulasi bayar lunas).
- **Concurrency Control**: Menjalankan transaksi Drizzle (`db.transaction`) dan menyertakan `.for('update')` pada kueri select trip untuk menghindari kondisi *double booking* jika dua transaksi bersamaan mengakses trip yang sama.
- **Validasi Zod**: Form pemesanan divalidasi secara real-time di sisi client menggunakan skema `bookingSchema` sebelum data dikirim ke API.
- **Invoice & E-Ticket Flow**:
  - Mengambil response JSON dari `POST /api/bookings` untuk memuat halaman Invoice QRIS.
  - Mengirim `PATCH /api/bookings/[id]` ketika tombol "Simulasi Bayar Instan" diklik, lalu menampilkan E-Ticket yang sukses diverifikasi lunas jika patch berhasil.

### Checklist Tugas
- [x] Buat API Route Handler untuk pembuatan booking (`src/app/api/bookings/route.js`) dengan validasi Zod, transaksi Drizzle, dan penguncian baris `for('update')`.
- [x] Buat API Route Handler untuk simulasi pembayaran (`src/app/api/bookings/[id]/route.js`) untuk memperbarui status booking menjadi `PAID` (dengan `await params` sesuai spesifikasi Next.js 15+).
- [x] Integrasikan Zod validation pada form booking di `TripExplorer.js` untuk memvalidasi nama, nomor HP, email, dan jumlah tiket secara real-time dengan pesan error.
- [x] Hubungkan submit handler form booking di `TripExplorer.js` ke API `POST /api/bookings` dan simulasikan pembayaran dengan memanggil API `PATCH /api/bookings/[id]`.

## Phase 5: Admin Dashboard & Assets
- [x] Build Admin Dashboard Analytics (Revenue, Occupancy).
- [x] Implement CRUD for Trips (including dynamic Itinerary inputs).
- [x] Integrate UploadThing/Cloudinary for Trip Banner images (implemented with local folder fallback `public/uploads`).
- [x] Implement Soft Delete for Trips.

## Phase 6: Transactional Emails & Notifications
- [ ] Setup Resend API integration.
- [ ] Create React Email templates (Booking Confirmation, E-Ticket).
- [ ] Trigger email sending on Booking creation and Payment success.
- [ ] Implement E-Ticket QR Code generation.

## Phase 7: Final Polish & Deployment
- [ ] Final UI/UX review (Motions, Transitions, Accessibility).
- [ ] Setup Production Dockerfile.
- [ ] End-to-end (E2E) testing for Booking flow.
