export const mockTrips = [
  {
    id: 1,
    title: "Jogja Heritage Cultural Tour",
    description: "Menjelajahi mahakarya arsitektur kuno Jawa yang agung. Mulai dari kemegahan Candi Borobudur sebagai candi Buddha terbesar di dunia, keindahan Candi Prambanan yang menawan saat senja, hingga mengeksplorasi reruntuhan istana air Ratu Boko yang mistis. Tur ini dikemas secara eksklusif dengan pemandu lokal bersertifikat yang akan menceritakan sejarah mendalam dari sudut pandang sejarahwan lokal.",
    category: "Heritage",
    price: 450000,
    maxCapacity: 15,
    remainingSlots: 12,
    startDate: "2026-07-10T08:00:00.000Z",
    endDate: "2026-07-11T17:00:00.000Z",
    bannerImage: "/images/heritage.png",
    itineraries: [
      {
        dayNumber: 1,
        title: "Eksplorasi Borobudur & Makan Siang Tradisional",
        activities: "Berkumpul di meeting point (Yogyakarta Station) jam 07.30 pagi. Perjalanan darat dengan AC premium menuju Candi Borobudur. Eksplorasi candi didampingi guide lokal khusus Borobudur. Setelah selesai, menikmati makan siang kuliner tradisional khas Jawa di restoran bernuansa alam pedesaan. Sore hari, mengunjungi candi Ratu Boko untuk menikmati pemandangan sunset yang legendaris."
      },
      {
        dayNumber: 2,
        title: "Keagungan Prambanan & Belanja Cinderamata",
        activities: "Pagi hari pukul 09.00 menuju Candi Prambanan. Menelusuri sejarah legenda Roro Jonggrang dan relief Ramayana yang mengagumkan. Makan siang di resto lokal bernuansa Jogja klasik. Sore hari dilanjutkan berburu kerajinan tangan dan batik tulis eksklusif di sentra industri perajin lokal di sekitar Sleman. Trip berakhir jam 17.00 di titik kumpul awal."
      }
    ],
    inclusions: [
      { item: "Transportasi AC Premium (HiAce Commuter)", isExclusion: false },
      { item: "Tiket Masuk Candi Borobudur (Akses Naik Candi)", isExclusion: false },
      { item: "Tiket Masuk Candi Prambanan & Ratu Boko", isExclusion: false },
      { item: "Makan Siang Tradisional 2x", isExclusion: false },
      { item: "Pemandu Lokal Berlisensi HPI", isExclusion: false },
      { item: "Air Mineral Botol Dingin Selama Trip", isExclusion: false },
      { item: "Tiket Pesawat / Kereta dari Kota Asal", isExclusion: true },
      { item: "Pengeluaran Pribadi & Tips Guide", isExclusion: true }
    ]
  },
  {
    id: 2,
    title: "Merapi Lava & Cave Tubing Adventure",
    description: "Petualangan pemacu adrenalin di dua alam berbeda dalam satu akhir pekan. Rasakan sensasi menerjang pasir dan batuan vulkanik Gunung Merapi menggunakan Jeep 4x4 terbuka, mengunjungi Bunker Kaliadem dan sisa-sisa keganasan erupsi. Setelah itu, tenangkan diri Anda dengan menyusuri sungai bawah tanah yang magis di dalam Gua Pindul serta bersenang-senang melakukan body rafting di Sungai Oya yang jernih.",
    category: "Adventure",
    price: 600000,
    maxCapacity: 20,
    remainingSlots: 2,
    startDate: "2026-07-18T07:00:00.000Z",
    endDate: "2026-07-19T18:00:00.000Z",
    bannerImage: "/images/adventure.png",
    itineraries: [
      {
        dayNumber: 1,
        title: "Jeep Lava Tour Merapi & Bunker Kaliadem",
        activities: "Pukul 07.00, penjemputan dari Jogja Kota menuju lereng Merapi. Berpindah ke armada Jeep 4x4 terbuka. Mengunjungi Museum Sisa Hartaku yang mengharukan, dilanjutkan memicu adrenalin di track basah Sungai Kalikuning. Siang hari makan siang khas lereng Merapi (Kopi Klotok / Warung Kopi Merapi). Sore hari check-in hotel area Kaliurang dan santai."
      },
      {
        dayNumber: 2,
        title: "Cave Tubing Gua Pindul & Rafting Sungai Oya",
        activities: "Pukul 08.00 perjalanan ke Gunungkidul. Mengenakan jaket pelampung dan ban pelampung. Menyusuri keindahan stalaktit Gua Pindul sepanjang 350 meter selama 1 jam. Dilanjutkan berenang bebas dan body rafting di air terjun Sungai Oya. Makan siang menu nasi merah sayur lombok ijo khas Gunungkidul. Kembali ke Kota Jogja jam 18.00."
      }
    ],
    inclusions: [
      { item: "Sewa Jeep 4x4 + Driver & Bahan Bakar", isExclusion: false },
      { item: "Tiket Masuk & Retribusi Wisata Gua Pindul", isExclusion: false },
      { item: "Peralatan Safety (Pelampung, Helm, Ban Dalam)", isExclusion: false },
      { item: "Dokumentasi Foto & Video GoPro", isExclusion: false },
      { item: "Makan Siang Prasmanan Khas Gunungkidul", isExclusion: false },
      { item: "Akomodasi 1 Malam di Kaliurang (Twin Sharing)", isExclusion: false },
      { item: "Makan Malam & Keperluan Pribadi", isExclusion: true },
      { item: "Asuransi Perjalanan Tambahan", isExclusion: true }
    ]
  },
  {
    id: 3,
    title: "Gunungkidul Ocean & Sunset Escape",
    description: "Melarikan diri dari kesibukan perkotaan menuju garis pantai berpasir putih Gunungkidul yang menawan. Kita akan menelusuri keindahan tebing-tebing karang terjal, bersantai di Pantai Sadranan dengan opsi snorkeling seru, hingga menikmati santap sore sambil menanti senja terbaik di Obelix Hills atau Heha Sky View yang Instagrammable dengan lanskap kota Jogja dari ketinggian.",
    category: "Nature",
    price: 350000,
    maxCapacity: 25,
    remainingSlots: 18,
    startDate: "2026-07-25T08:00:00.000Z",
    endDate: "2026-07-25T20:00:00.000Z",
    bannerImage: "/images/sunset.png",
    itineraries: [
      {
        dayNumber: 1,
        title: "Pantai Sadranan, Snorkeling, & Senja Heha Sky",
        activities: "Berkumpul jam 07.30 pagi. Perjalanan langsung ke Pantai Sadranan. Kegiatan bebas di pantai: menikmati air laut jernih, bermain pasir putih, atau snorkeling melihat terumbu karang. Siang hari makan siang seafood segar tangkapan nelayan lokal di pinggir pantai. Jam 15.00 perjalanan menuju Heha Sky View / Obelix Hills. Menikmati sunset spektakuler dan makan malam ringan di atas bukit karang. Kembali ke Jogja pukul 20.00."
      }
    ],
    inclusions: [
      { item: "Sewa Mobil AC Bersama + BBM + Driver", isExclusion: false },
      { item: "Tiket Masuk Kawasan Pantai Gunungkidul", isExclusion: false },
      { item: "Tiket Masuk Heha Sky View / Obelix Hills", isExclusion: false },
      { item: "Makan Siang Paket Seafood Segar", isExclusion: false },
      { item: "Peralatan Snorkeling Lengkap + Pemandu Snorkel", isExclusion: false },
      { item: "Pengeluaran Pribadi (Belanja Oleh-oleh)", isExclusion: true },
      { item: "Wahana Foto Berbayar di Lokasi Heha Sky", isExclusion: true }
    ]
  }
];
