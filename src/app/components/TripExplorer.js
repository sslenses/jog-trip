'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { bookingSchema } from '../../lib/validations.js';
import * as Dialog from '@radix-ui/react-dialog';
import * as Tabs from '@radix-ui/react-tabs';
import {
  Search,
  Calendar,
  Users,
  MapPin,
  Check,
  X,
  Clock,
  ArrowRight,
  DollarSign,
  Compass,
  Plus,
  Trash,
  Eye,
  Briefcase
} from 'lucide-react';

export default function TripExplorer({ initialTrips }) {
  // --- States ---
  const [trips, setTrips] = useState(initialTrips);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Booking Form State
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [ticketQuantity, setTicketQuantity] = useState(1);
  const [bookingError, setBookingError] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [bookingLoading, setBookingLoading] = useState(false);
  const [paymentLoading, setPaymentLoading] = useState(false);

  const validateField = (name, value) => {
    const dataToValidate = {
      tripId: selectedTrip?.id,
      customerName: name === 'customerName' ? value : customerName,
      customerEmail: name === 'customerEmail' ? value : customerEmail,
      customerPhone: name === 'customerPhone' ? value : customerPhone,
      ticketQuantity: name === 'ticketQuantity' ? parseInt(value) || 0 : ticketQuantity,
      totalPrice: (selectedTrip?.price || 0) * (name === 'ticketQuantity' ? parseInt(value) || 0 : ticketQuantity),
    };

    const parsed = bookingSchema.safeParse(dataToValidate);
    if (parsed.success) {
      setFormErrors((prev) => ({ ...prev, [name]: '' }));
    } else {
      const issue = parsed.error.issues.find((i) => i.path.includes(name));
      setFormErrors((prev) => ({
        ...prev,
        [name]: issue ? issue.message : '',
      }));
    }
  };

  // Booking Flow & History States
  const [activeBooking, setActiveBooking] = useState(null); // Current invoice being paid
  const [countdown, setCountdown] = useState(900); // 15 minutes timer in seconds
  const [timerActive, setTimerActive] = useState(false);
  const [bookingsList, setBookingsList] = useState([]);


  // Sync with initialTrips from server
  useEffect(() => {
    setTrips(initialTrips);
  }, [initialTrips]);

  // Load bookings from localStorage
  useEffect(() => {
    const savedBookings = localStorage.getItem('ja_bookings');
    if (savedBookings) {
      setBookingsList(JSON.parse(savedBookings));
    }
  }, []);

  // Sync bookings state to LocalStorage
  const updateBookingsStateAndStorage = (newBookingsList) => {
    setBookingsList(newBookingsList);
    localStorage.setItem('ja_bookings', JSON.stringify(newBookingsList));
  };

  // --- Invoice Timer Effect ---
  useEffect(() => {
    let interval = null;
    if (timerActive && countdown > 0) {
      interval = setInterval(() => {
        setCountdown((prev) => prev - 1);
      }, 1000);
    } else if (countdown === 0) {
      setTimerActive(false);
      if (activeBooking && activeBooking.paymentStatus === 'PENDING') {
        handleCancelBooking(activeBooking.bookingCode);
      }
    }
    return () => clearInterval(interval);
  }, [timerActive, countdown, activeBooking]);

  const startInvoiceTimer = () => {
    setCountdown(900); // Reset to 15 mins
    setTimerActive(true);
  };

  // --- Formatters ---
  const formatRupiah = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value);
  };

  const formatDate = (isoString) => {
    if (!isoString) return '';
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(isoString).toLocaleDateString('id-ID', options);
  };

  // --- Handlers ---
  const handleOpenDetails = (trip) => {
    setSelectedTrip(trip);
    setTicketQuantity(1);
    setCustomerName('');
    setCustomerEmail('');
    setCustomerPhone('');
    setBookingError('');
    setIsDialogOpen(true);
  };

  // User booking action
  const handleCreateBooking = async (e) => {
    e.preventDefault();
    setBookingError('');
    setFormErrors({});

    const dataToValidate = {
      tripId: selectedTrip?.id,
      customerName,
      customerEmail,
      customerPhone,
      ticketQuantity: parseInt(ticketQuantity) || 1,
      totalPrice: selectedTrip?.price * ticketQuantity,
    };

    // Form validation using Zod
    const parsed = bookingSchema.safeParse(dataToValidate);
    if (!parsed.success) {
      const errorsObj = {};
      parsed.error.issues.forEach((issue) => {
        const path = issue.path[0];
        errorsObj[path] = issue.message;
      });
      setFormErrors(errorsObj);
      setBookingError('Harap perbaiki kesalahan pada formulir pemesanan.');
      return;
    }

    setBookingLoading(true);

    try {
      const response = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(dataToValidate),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gagal membuat pemesanan');
      }

      // Decrement quota client-side
      const updatedTrips = trips.map((t) => {
        if (t.id === selectedTrip.id) {
          return {
            ...t,
            remainingSlots: t.remainingSlots - ticketQuantity,
          };
        }
        return t;
      });
      setTrips(updatedTrips);

      // Add booking in client history list
      const updatedBookings = [data, ...bookingsList];
      updateBookingsStateAndStorage(updatedBookings);

      // Direct to invoice
      setActiveBooking(data);
      setIsDialogOpen(false);
      startInvoiceTimer();

      // Smooth scroll to invoice section
      setTimeout(() => {
        document.getElementById('invoice-section')?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    } catch (err) {
      setBookingError(err.message || 'Terjadi kesalahan sistem, silakan coba lagi.');
    } finally {
      setBookingLoading(false);
    }
  };

  // Cancel pending booking via API
  const handleCancelBooking = async (bookingCode) => {
    try {
      const response = await fetch(`/api/bookings/${bookingCode}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paymentStatus: 'CANCELLED' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gagal memproses pembatalan');
      }

      // Restore slots locally
      const booking = bookingsList.find((b) => b.bookingCode === bookingCode);
      if (booking) {
        const updatedTrips = trips.map((t) => {
          if (t.id === booking.tripId) {
            return {
              ...t,
              remainingSlots: Math.min(t.maxCapacity, t.remainingSlots + booking.ticketQuantity),
            };
          }
          return t;
        });
        setTrips(updatedTrips);
      }

      // Update local bookings status
      const updatedBookings = bookingsList.map((b) => {
        if (b.bookingCode === bookingCode) {
          return { ...b, paymentStatus: 'CANCELLED' };
        }
        return b;
      });
      updateBookingsStateAndStorage(updatedBookings);

      if (activeBooking && activeBooking.bookingCode === bookingCode) {
        setActiveBooking({ ...activeBooking, paymentStatus: 'CANCELLED' });
        setTimerActive(false);
      }
    } catch (err) {
      alert(err.message || 'Gagal membatalkan pemesanan.');
    }
  };

  // Simulate QRIS Payment Instant success via API
  const handleSimulatePayment = async () => {
    if (!activeBooking) return;
    setPaymentLoading(true);

    try {
      const response = await fetch(`/api/bookings/${activeBooking.bookingCode}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gagal memproses pembayaran');
      }

      // Update active invoice status
      setActiveBooking(data);
      setTimerActive(false);

      // Sync local bookings history status
      const updatedBookings = bookingsList.map((b) => {
        if (b.bookingCode === activeBooking.bookingCode) {
          return { ...b, paymentStatus: 'PAID' };
        }
        return b;
      });
      updateBookingsStateAndStorage(updatedBookings);
    } catch (err) {
      alert(err.message || 'Simulasi pembayaran gagal.');
    } finally {
      setPaymentLoading(false);
    }
  };

  // Close invoice view
  const handleCloseInvoice = () => {
    setActiveBooking(null);
    setTimerActive(false);
  };

  // --- Admin Add Trip Handlers ---
  const handleAddItineraryField = () => {
    setNewTripItineraries([...newTripItineraries, { dayNumber: newTripItineraries.length + 1, title: '', activities: '' }]);
  };

  const handleRemoveItineraryField = (index) => {
    const list = [...newTripItineraries];
    list.splice(index, 1);
    const updated = list.map((item, i) => ({ ...item, dayNumber: i + 1 }));
    setNewTripItineraries(updated);
  };

  const handleAddInclusionField = () => {
    setNewTripInclusions([...newTripInclusions, { item: '', isExclusion: false }]);
  };

  const handleRemoveInclusionField = (index) => {
    const list = [...newTripInclusions];
    list.splice(index, 1);
    setNewTripInclusions(list);
  };

  const handleCreateTripAdmin = (e) => {
    e.preventDefault();
    if (!newTripTitle || !newTripDesc || !newTripPrice || !newTripCapacity || !newTripStartDate || !newTripEndDate) {
      alert('Semua kolom dasar wajib diisi!');
      return;
    }

    const priceNum = parseFloat(newTripPrice);
    const capacityNum = parseInt(newTripCapacity);

    const newTrip = {
      id: trips.length > 0 ? Math.max(...trips.map((t) => t.id)) + 1 : 1,
      title: newTripTitle,
      description: newTripDesc,
      category: newTripCategory,
      price: priceNum,
      maxCapacity: capacityNum,
      remainingSlots: capacityNum,
      startDate: new Date(newTripStartDate).toISOString(),
      endDate: new Date(newTripEndDate).toISOString(),
      bannerImage: newTripImage,
      itineraries: newTripItineraries.filter((it) => it.title.trim()),
      inclusions: newTripInclusions.filter((inc) => inc.item.trim())
    };

    const updated = [...trips, newTrip];
    setTrips(updated);

    // Reset admin form fields
    setNewTripTitle('');
    setNewTripDesc('');
    setNewTripCategory('Nature');
    setNewTripPrice('');
    setNewTripCapacity('');
    setNewTripStartDate('');
    setNewTripEndDate('');
    setNewTripItineraries([{ dayNumber: 1, title: '', activities: '' }]);
    setNewTripInclusions([{ item: '', isExclusion: false }]);
    alert('Trip Baru Berhasil Ditambahkan ke Database Lokal!');
  };

  const handleDeleteTripAdmin = (tripId) => {
    if (confirm('Apakah Anda yakin ingin menghapus paket open trip ini?')) {
      const updated = trips.filter((t) => t.id !== tripId);
      setTrips(updated);
    }
  };

  const handleAdminApproveBooking = async (bookingCode) => {
    try {
      const response = await fetch(`/api/bookings/${bookingCode}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paymentStatus: 'PAID' }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Gagal memproses persetujuan');
      }

      // Update local bookings status
      const updatedBookings = bookingsList.map((b) => {
        if (b.bookingCode === bookingCode) {
          return { ...b, paymentStatus: 'PAID' };
        }
        return b;
      });
      updateBookingsStateAndStorage(updatedBookings);

      if (activeBooking && activeBooking.bookingCode === bookingCode) {
        setActiveBooking(data);
        setTimerActive(false);
      }
    } catch (err) {
      alert(err.message || 'Gagal memproses persetujuan pembayaran.');
    }
  };

  const handleAdminCancelBooking = (bookingCode) => {
    if (confirm('Apakah Anda yakin ingin membatalkan pesanan ini? Kuota kursi akan dikembalikan.')) {
      handleCancelBooking(bookingCode);
    }
  };

  // --- Filtering list ---
  const filteredTrips = trips.filter((trip) => {
    const matchSearch =
      trip.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      trip.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = activeCategory === 'ALL' || trip.category.toUpperCase() === activeCategory;
    return matchSearch && matchCategory;
  });

  // --- Countdown formatter ---
  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="app-container">
        <>
          {/* Hero Section */}
          <section className="hero">
            <div className="container">
              <div className="hero-grid">
                <div className="hero-content">
                  <span className="hero-tag">Jelajahi Jogja Lebih Dekat</span>
                  <h1 className="hero-title">
                    Petualangan Seru <br />
                    <span>Open Trip Jogja</span>
                  </h1>
                  <p className="hero-desc">
                    Gabung bersama travelers lainnya! Temukan keindahan cagar budaya bersejarah, keseruan off-road lereng gunung berapi, hingga tebing pantai berpasir eksotis di Yogyakarta dengan kenyamanan VIP terjangkau.
                  </p>
                  <div className="hero-actions">
                    <a href="#explore" className="btn btn-primary">Mulai Eksplorasi <ArrowRight size={18} /></a>
                    <a href="#tentang" className="btn btn-secondary">Tentang Kami</a>
                  </div>
                </div>
                <div className="hero-image-container">
                  <Image
                    src="/images/heritage.png"
                    alt="Candi Sunset Yogyakarta"
                    fill
                    className="hero-image"
                    priority
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Booking & Invoice Section */}
          {activeBooking && (
            <section id="invoice-section" style={{ padding: '4rem 0', background: 'rgba(249, 115, 22, 0.05)', borderBottom: '1px solid rgba(249, 115, 22, 0.1)' }}>
              <div className="container" style={{ maxWidth: '680px' }}>
                <div className="glass-panel" style={{ padding: '2.5rem', borderRadius: '16px', border: '2px solid rgba(249, 115, 22, 0.2)', position: 'relative' }}>
                  <button onClick={handleCloseInvoice} style={{ position: 'absolute', top: '15px', right: '15px', border: 'none', background: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                    <X size={20} />
                  </button>

                  {activeBooking.paymentStatus === 'PENDING' ? (
                    <div>
                      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <span style={{ background: 'rgba(249, 115, 22, 0.1)', color: 'var(--color-cta)', fontWeight: 'bold', padding: '0.4rem 1rem', borderRadius: '9999px', fontSize: '0.8rem', textTransform: 'uppercase' }}>Menunggu Pembayaran</span>
                        <h2 style={{ marginTop: '1rem', fontSize: '1.5rem' }}>Invoice Pembayaran Open Trip</h2>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '5px' }}>Kode Booking: <strong>{activeBooking.bookingCode}</strong></p>
                      </div>

                      <div style={{ background: '#ffffff', borderRadius: '8px', padding: '1.25rem', marginBottom: '1.5rem', border: '1px solid rgba(14, 165, 233, 0.1)' }}>
                        <div style={{ display: 'flex', gap: '15px', marginBottom: '1rem', borderBottom: '1px solid #f1f5f9', paddingBottom: '1rem' }}>
                          <div style={{ position: 'relative', width: '80px', height: '60px', borderRadius: '6px', overflow: 'hidden' }}>
                            <Image src={activeBooking.tripImage} alt={activeBooking.tripTitle} fill style={{ objectFit: 'cover' }} />
                          </div>
                          <div>
                            <h4 style={{ fontSize: '1rem' }}>{activeBooking.tripTitle}</h4>
                            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)' }}>Mulai: {formatDate(activeBooking.tripStartDate)}</p>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 20px', fontSize: '0.85rem' }}>
                          <div>Nama Pemesan:</div>
                          <div style={{ fontWeight: 'bold', textAlign: 'right' }}>{activeBooking.customerName}</div>
                          <div>Kontak HP:</div>
                          <div style={{ fontWeight: 'bold', textAlign: 'right' }}>{activeBooking.customerPhone}</div>
                          <div>Jumlah Kursi:</div>
                          <div style={{ fontWeight: 'bold', textAlign: 'right' }}>{activeBooking.ticketQuantity} Tiket</div>
                        </div>

                        <div style={{ borderTop: '2px dashed #e2e8f0', marginTop: '1rem', paddingTop: '1rem', display: 'flex', justifycontent: 'space-between', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 'bold' }}>TOTAL TAGIHAN</span>
                          <span style={{ color: 'var(--color-cta)', fontWeight: 'bold', fontSize: '1.25rem' }}>{formatRupiah(activeBooking.totalPrice)}</span>
                        </div>
                      </div>

                      <div className="glass-panel" style={{ background: '#f0f9ff', padding: '1.5rem', borderRadius: '12px', textAlign: 'center', border: '1px solid rgba(14, 165, 233, 0.2)' }}>
                        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', color: 'var(--color-cta)', fontWeight: 'bold', marginBottom: '1rem' }}>
                          <Clock size={20} />
                          <span>Selesaikan Pembayaran Dalam:</span>
                          <span style={{ fontSize: '1.15rem' }}>{formatTimer(countdown)}</span>
                        </div>

                        <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', background: '#ffffff', padding: '1.5rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1rem', boxShadow: 'var(--shadow-sm)' }}>
                          <div style={{ width: '160px', height: '160px', position: 'relative' }}>
                            <svg viewBox="0 0 100 100" style={{ width: '100%', height: '100%' }}>
                              <rect width="100" height="100" fill="#ffffff" />
                              <rect x="5" y="5" width="20" height="20" fill="#000000" />
                              <rect x="8" y="8" width="14" height="14" fill="#ffffff" />
                              <rect x="11" y="11" width="8" height="8" fill="#000000" />
                              <rect x="75" y="5" width="20" height="20" fill="#000000" />
                              <rect x="78" y="8" width="14" height="14" fill="#ffffff" />
                              <rect x="81" y="11" width="8" height="8" fill="#000000" />
                              <rect x="5" y="75" width="20" height="20" fill="#000000" />
                              <rect x="8" y="78" width="14" height="14" fill="#ffffff" />
                              <rect x="11" y="81" width="8" height="8" fill="#000000" />
                              <rect x="30" y="10" width="5" height="15" fill="#000000" />
                              <rect x="40" y="5" width="15" height="5" fill="#000000" />
                              <rect x="60" y="15" width="10" height="10" fill="#000000" />
                              <rect x="35" y="30" width="30" height="5" fill="#000000" />
                              <rect x="10" y="40" width="5" height="20" fill="#000000" />
                              <rect x="25" y="45" width="10" height="10" fill="#000000" />
                              <rect x="50" y="40" width="15" height="25" fill="#000000" />
                              <rect x="70" y="35" width="20" height="5" fill="#000000" />
                              <rect x="75" y="50" width="5" height="15" fill="#000000" />
                              <rect x="15" y="65" width="15" height="5" fill="#000000" />
                              <rect x="35" y="60" width="10" height="10" fill="#000000" />
                              <rect x="70" y="70" width="20" height="20" fill="#000000" />
                              <rect x="73" y="73" width="14" height="14" fill="#ffffff" />
                              <rect x="76" y="76" width="8" height="8" fill="#000000" />
                              <path d="M 40 40 L 45 40 L 45 45 L 40 45 Z" fill="#f97316" />
                              <path d="M 45 45 L 50 45 L 50 50 L 45 50 Z" fill="#0ea5e9" />
                            </svg>
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: 'bold', letterSpacing: '2px', color: 'var(--color-text-muted)', marginTop: '5px' }}>QRIS DIGITAL PAYMENT</span>
                        </div>

                        <p style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', lineHeight: '1.4', marginBottom: '1.25rem' }}>
                          Scan kode QRIS di atas menggunakan dompet digital Anda (Gopay, OVO, Dana, LinkAja) atau Mobile Banking.
                        </p>

                        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                          <button onClick={handleSimulatePayment} className="btn btn-cta" style={{ width: '100%' }}>Simulasi Bayar Instan (Lunas)</button>
                          <button onClick={() => handleCancelBooking(activeBooking.bookingCode)} className="btn btn-secondary" style={{ color: '#ef4444', borderColor: '#ef4444' }}>Batalkan</button>
                        </div>
                      </div>
                    </div>
                  ) : activeBooking.paymentStatus === 'PAID' ? (
                    <div>
                      <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                        <span style={{ background: '#d1fae5', color: '#065f46', fontWeight: 'bold', padding: '0.4rem 1.25rem', borderRadius: '9999px', fontSize: '0.8rem', textTransform: 'uppercase' }}>Pembayaran Sukses / Lunas</span>
                        <h2 style={{ marginTop: '1rem', fontSize: '1.75rem', color: '#065f46' }}>E-Ticket Open Trip Jogja</h2>
                        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>Simpan tiket ini untuk verifikasi saat keberangkatan</p>
                      </div>

                      <div style={{ background: 'linear-gradient(135deg, #0ea5e9 0%, #0c4a6e 100%)', color: '#ffffff', borderRadius: '16px', overflow: 'hidden', boxShadow: 'var(--shadow-xl)', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <div style={{ padding: '1.5rem', borderBottom: '1px dashed rgba(255, 255, 255, 0.2)', position: 'relative' }}>
                          <div style={{ fontSize: '0.75rem', textTransform: 'uppercase', opacity: '0.8', letterSpacing: '1px' }}>Voucher Perjalanan Resmi</div>
                          <h3 style={{ color: '#ffffff', fontSize: '1.35rem', marginTop: '5px' }}>{activeBooking.tripTitle}</h3>
                          <p style={{ fontSize: '0.85rem', opacity: '0.9', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '5px' }}>
                            <Calendar size={14} /> Tanggal Mulai: {formatDate(activeBooking.tripStartDate)}
                          </p>

                          <div style={{ position: 'absolute', width: '20px', height: '20px', borderRadius: '9999px', background: '#fff', bottom: '-10px', left: '-10px' }}></div>
                          <div style={{ position: 'absolute', width: '20px', height: '20px', borderRadius: '9999px', background: '#fff', bottom: '-10px', right: '-10px' }}></div>
                        </div>

                        <div style={{ padding: '1.5rem', display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '15px', alignItems: 'center' }}>
                          <div>
                            <div style={{ marginBottom: '10px' }}>
                              <span style={{ fontSize: '0.7rem', opacity: '0.7', textTransform: 'uppercase', display: 'block' }}>KODE BOOKING</span>
                              <strong style={{ fontSize: '1.15rem', letterSpacing: '1px' }}>{activeBooking.bookingCode}</strong>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '5px', fontSize: '0.85rem', opacity: '0.9' }}>
                              <div>Peserta: <strong>{activeBooking.customerName}</strong></div>
                              <div>Jumlah: <strong>{activeBooking.ticketQuantity} Kursi / Peserta</strong></div>
                              <div>Kontak: <strong>{activeBooking.customerPhone}</strong></div>
                            </div>
                          </div>

                          <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                            <div style={{ background: '#ffffff', padding: '10px', borderRadius: '8px', display: 'inline-block' }}>
                              <svg viewBox="0 0 100 100" style={{ width: '85px', height: '85px' }}>
                                <rect width="100" height="100" fill="#ffffff" />
                                <rect x="5" y="5" width="20" height="20" fill="#065f46" />
                                <rect x="8" y="8" width="14" height="14" fill="#ffffff" />
                                <rect x="11" y="11" width="8" height="8" fill="#065f46" />
                                <rect x="75" y="5" width="20" height="20" fill="#065f46" />
                                <rect x="78" y="8" width="14" height="14" fill="#ffffff" />
                                <rect x="81" y="11" width="8" height="8" fill="#065f46" />
                                <rect x="5" y="75" width="20" height="20" fill="#065f46" />
                                <rect x="8" y="78" width="14" height="14" fill="#ffffff" />
                                <rect x="11" y="81" width="8" height="8" fill="#065f46" />
                                <rect x="30" y="30" width="40" height="40" fill="#065f46" />
                                <rect x="35" y="35" width="30" height="30" fill="#ffffff" />
                                <text x="50" y="55" fontSize="16" fontWeight="bold" textAnchor="middle" fill="#065f46">OK</text>
                              </svg>
                            </div>
                            <span style={{ fontSize: '0.65rem', textTransform: 'uppercase', opacity: '0.8', marginTop: '5px', fontWeight: 'bold' }}>Terverifikasi</span>
                          </div>
                        </div>
                      </div>

                      <div style={{ marginTop: '1.5rem', background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '0.85rem', lineHeight: '1.5' }}>
                        <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--color-text)', marginBottom: '8px' }}>
                          <Check size={18} style={{ color: '#10b981' }} /> Petunjuk Keberangkatan:
                        </h4>
                        <ol style={{ paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '5px', color: 'var(--color-text-muted)' }}>
                          <li>Hadir di titik kumpul <strong>Stasiun Tugu Yogyakarta</strong> paling lambat 30 menit sebelum trip dimulai.</li>
                          <li>Tunjukkan E-Ticket ini (melalui HP) ke koordinator lapangan kami.</li>
                          <li>Bawalah pakaian ganti, topi, kacamata hitam, tabir surya, dan obat pribadi.</li>
                          <li>Grup WhatsApp koordinasi trip akan dibuat oleh admin H-1 keberangkatan.</li>
                        </ol>
                      </div>

                      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '10px' }}>
                        <button onClick={() => window.print()} className="btn btn-primary" style={{ flex: '1' }}>Cetak Tiket</button>
                        <button onClick={handleCloseInvoice} className="btn btn-secondary" style={{ flex: '1' }}>Kembali ke Beranda</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '1rem 0' }}>
                      <X size={48} style={{ color: '#ef4444', margin: '0 auto 15px' }} />
                      <h3>Pemesanan Dibatalkan</h3>
                      <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginTop: '5px' }}>Batas waktu pembayaran telah habis atau pesanan dibatalkan secara manual.</p>
                      <button onClick={handleCloseInvoice} className="btn btn-primary" style={{ marginTop: '1.5rem' }}>Kembali Ke Beranda</button>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* Search & Kategori Filter */}
          <section id="explore" className="filter-section">
            <div className="container">
              <div className="filter-bar glass-panel">
                <div className="filter-row">
                  <div className="search-input-wrapper">
                    <Search size={20} />
                    <input
                      type="text"
                      className="search-input"
                      placeholder="Cari trip impian Anda di Jogja... (contoh: Candi, Adventure, Jeep)"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                    />
                  </div>
                  <div className="category-buttons">
                    {['ALL', 'HERITAGE', 'ADVENTURE', 'NATURE'].map((cat) => (
                      <button
                        key={cat}
                        className={`cat-btn ${activeCategory === cat ? 'active' : ''}`}
                        onClick={() => setActiveCategory(cat)}
                      >
                        {cat === 'ALL' ? 'Semua Paket' : cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Trips Grid Section */}
          <section className="trips-section">
            <div className="container">
              <div className="section-header">
                <h2 className="section-title font-bold text-center">Pilihan Open Trip Populer</h2>
                <p className="section-subtitle">Pilih jadwal petualangan bersama travelers lain dan dapatkan teman baru</p>
              </div>

              {filteredTrips.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--color-text-muted)' }}>
                  <Compass size={48} style={{ margin: '0 auto 15px', color: 'rgba(14, 165, 233, 0.4)' }} />
                  <p>Tidak ada paket trip yang cocok dengan kriteria pencarian Anda.</p>
                </div>
              ) : (
                <div className="trips-grid">
                  {filteredTrips.map((trip) => {
                    const isLowSlots = trip.remainingSlots <= 3;
                    return (
                      <div
                        key={trip.id}
                        className="trip-card"
                        onClick={() => handleOpenDetails(trip)}
                      >
                        <div className="trip-card-image-wrapper">
                          <Image
                            src={trip.bannerImage}
                            alt={trip.title}
                            fill
                            className="trip-card-image"
                          />
                          <span className="trip-category-badge">{trip.category}</span>
                        </div>
                        <div className="trip-card-content">
                          <div className="trip-card-meta">
                            <span className="trip-card-meta-item">
                              <Calendar size={14} /> {formatDate(trip.startDate)}
                            </span>
                            <span className={`slots-left ${isLowSlots ? 'low' : ''}`}>
                              {isLowSlots ? `🚨 Hanya sisa ${trip.remainingSlots} Kursi!` : `${trip.remainingSlots} Kursi Tersisa`}
                            </span>
                          </div>
                          <h3 className="trip-card-title">{trip.title}</h3>
                          <p className="trip-card-desc">{trip.description}</p>
                          <div className="trip-card-footer">
                            <div className="trip-card-price">
                              <span className="trip-card-price-label">Mulai Dari</span>
                              <span className="trip-card-price-value">
                                {formatRupiah(trip.price)}
                                <span>/pax</span>
                              </span>
                            </div>
                            <span className="btn btn-primary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>Detail Trip</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </>

      {/* Detail Trip Dialog Modal */}
      {selectedTrip && (
        <Dialog.Root open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <Dialog.Portal>
            <Dialog.Overlay className="dialog-overlay" />
            <Dialog.Content className="dialog-content">
              <Dialog.Close className="dialog-close">
                <X size={18} />
              </Dialog.Close>

              <Dialog.Title style={{ fontSize: '1.45rem', paddingRight: '30px' }}>{selectedTrip.title}</Dialog.Title>
              <div style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', display: 'flex', gap: '15px', alignItems: 'center', marginTop: '6px' }}>
                <span style={{ background: 'rgba(14, 165, 233, 0.1)', color: 'var(--color-primary)', fontWeight: 'bold', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', fontSize: '0.75rem' }}>{selectedTrip.category}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}><Calendar size={14} /> {formatDate(selectedTrip.startDate)} - {formatDate(selectedTrip.endDate)}</span>
              </div>

              {/* Radix Tabs */}
              <Tabs.Root className="tabs-root" defaultValue="detail">
                <Tabs.List className="tabs-list">
                  <Tabs.Trigger className="tabs-trigger" value="detail">Info & Booking</Tabs.Trigger>
                  <Tabs.Trigger className="tabs-trigger" value="itinerary">Itinerary</Tabs.Trigger>
                  <Tabs.Trigger className="tabs-trigger" value="facilities">Fasilitas</Tabs.Trigger>
                </Tabs.List>

                {/* Tab: Detail */}
                <Tabs.Content className="tabs-content" value="detail">
                  <div style={{ fontSize: '0.95rem', lineHeight: '1.6', color: 'var(--color-text-muted)', marginBottom: '1.5rem' }}>
                    {selectedTrip.description}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', background: '#f8fafc', padding: '1.25rem', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '1.5rem' }}>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Harga Tiket</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: 'var(--color-cta)' }}>
                        {formatRupiah(selectedTrip.price)}
                        <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 'normal' }}>/pax</span>
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', textTransform: 'uppercase' }}>Ketersediaan Kursi</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: selectedTrip.remainingSlots <= 3 ? 'var(--color-cta)' : 'var(--color-primary)' }}>
                        {selectedTrip.remainingSlots} <span style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', fontWeight: 'normal' }}>Kursi Tersisa</span>
                      </div>
                    </div>
                  </div>

                  {/* Booking Form */}
                  {selectedTrip.remainingSlots > 0 ? (
                    <div style={{ borderTop: '1px solid rgba(14, 165, 233, 0.1)', paddingTop: '1.5rem' }}>
                      <h4 style={{ fontSize: '1.1rem', marginBottom: '1rem', color: 'var(--color-text)' }}>Formulir Pemesanan Tiket</h4>
                      {bookingError && (
                        <div style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fee2e2', padding: '0.75rem', borderRadius: '8px', fontSize: '0.85rem', marginBottom: '1rem' }}>
                          ⚠️ {bookingError}
                        </div>
                      )}
                      <form onSubmit={handleCreateBooking} className="booking-form">
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                          <div className="form-group">
                            <label className="form-label">Nama Lengkap (Sesuai KTP)</label>
                            <input
                              type="text"
                              className="form-input"
                              placeholder="Contoh: Sidiq Ahmad"
                              value={customerName}
                              onChange={(e) => {
                                setCustomerName(e.target.value);
                                validateField('customerName', e.target.value);
                              }}
                              disabled={bookingLoading}
                              required
                            />
                            {formErrors.customerName && (
                              <span style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                                {formErrors.customerName}
                              </span>
                            )}
                          </div>
                          <div className="form-group">
                            <label className="form-label">Nomor WhatsApp Aktif</label>
                            <input
                              type="tel"
                              className="form-input"
                              placeholder="Contoh: 081234567890"
                              value={customerPhone}
                              onChange={(e) => {
                                setCustomerPhone(e.target.value);
                                validateField('customerPhone', e.target.value);
                              }}
                              disabled={bookingLoading}
                              required
                            />
                            {formErrors.customerPhone && (
                              <span style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                                {formErrors.customerPhone}
                              </span>
                            )}
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '15px' }}>
                          <div className="form-group">
                            <label className="form-label">Alamat Email</label>
                            <input
                              type="email"
                              className="form-input"
                              placeholder="Contoh: sidiq@example.com"
                              value={customerEmail}
                              onChange={(e) => {
                                setCustomerEmail(e.target.value);
                                validateField('customerEmail', e.target.value);
                              }}
                              disabled={bookingLoading}
                              required
                            />
                            {formErrors.customerEmail && (
                              <span style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                                {formErrors.customerEmail}
                              </span>
                            )}
                          </div>
                          <div className="form-group">
                            <label className="form-label">Jumlah Tiket (Pax)</label>
                            <input
                              type="number"
                              className="form-input"
                              min="1"
                              max={selectedTrip.remainingSlots}
                              value={ticketQuantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0;
                                setTicketQuantity(val);
                                validateField('ticketQuantity', val);
                              }}
                              disabled={bookingLoading}
                              required
                            />
                            {formErrors.ticketQuantity && (
                              <span style={{ color: '#ef4444', fontSize: '0.75rem', marginTop: '4px', display: 'block' }}>
                                {formErrors.ticketQuantity}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="price-summary">
                          <div className="price-summary-row">
                            <span>Harga Satuan:</span>
                            <span>{formatRupiah(selectedTrip.price)}</span>
                          </div>
                          <div className="price-summary-row">
                            <span>Jumlah Tiket:</span>
                            <span>{ticketQuantity} Pax</span>
                          </div>
                          <div className="price-summary-row total">
                            <span>TOTAL HARGA</span>
                            <span className="price-summary-value">{formatRupiah(selectedTrip.price * ticketQuantity)}</span>
                          </div>
                        </div>

                        <button
                          type="submit"
                          className="btn btn-cta"
                          style={{ width: '100%', marginTop: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}
                          disabled={bookingLoading}
                        >
                          {bookingLoading ? (
                            <>
                              <svg className="animate-spin" style={{ width: '16px', height: '16px', border: '2px solid transparent', borderTopColor: 'currentColor', borderRadius: '50%', animation: 'spin 1s linear infinite' }} viewBox="0 0 24 24"></svg>
                              <span>Memproses Pemesanan...</span>
                            </>
                          ) : (
                            'Lanjutkan Ke Pembayaran'
                          )}
                        </button>
                      </form>
                    </div>
                  ) : (
                    <div style={{ background: '#fef2f2', color: '#ef4444', padding: '1rem', borderRadius: '8px', textAlign: 'center', fontWeight: 'bold' }}>
                      Pemesanan ditutup. Mohon maaf, kuota kursi open trip ini sudah penuh terjual!
                    </div>
                  )}
                </Tabs.Content>

                {/* Tab: Itinerary */}
                <Tabs.Content className="tabs-content" value="itinerary">
                  <div className="timeline">
                    {selectedTrip.itineraries && selectedTrip.itineraries.map((it) => (
                      <div key={it.dayNumber || it.id} className="timeline-item">
                        <div className="timeline-node"></div>
                        <div className="timeline-day">HARI {it.dayNumber}</div>
                        <h4 className="timeline-title">{it.title}</h4>
                        <p className="timeline-activities">{it.activities}</p>
                      </div>
                    ))}
                  </div>
                </Tabs.Content>

                {/* Tab: Facilities */}
                <Tabs.Content className="tabs-content" value="facilities">
                  <div className="facilities-grid">
                    <div>
                      <h4 className="facility-list-title">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check" style={{ color: '#10b981' }}><path d="M20 6 9 17l-5-5" /></svg>
                        Sudah Termasuk (Inclusions)
                      </h4>
                      <ul className="facility-list">
                        {selectedTrip.inclusions && selectedTrip.inclusions
                          .filter((inc) => !inc.isExclusion)
                          .map((inc, index) => (
                            <li key={index} className="facility-item inclusion">
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-check-circle-2" style={{ color: '#10b981' }}><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" /><path d="m9 12 2 2 4-4" /></svg>
                              <span>{inc.item}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="facility-list-title exclusions">
                        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x" style={{ color: '#ef4444' }}><path d="M18 6 6 18M6 6l12 12" /></svg>
                        Tidak Termasuk (Exclusions)
                      </h4>
                      <ul className="facility-list">
                        {selectedTrip.inclusions && selectedTrip.inclusions
                          .filter((inc) => inc.isExclusion)
                          .map((inc, index) => (
                            <li key={index} className="facility-item exclusion">
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-x-circle" style={{ color: '#ef4444' }}><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6M9 9l6 6" /></svg>
                              <span>{inc.item}</span>
                            </li>
                          ))}
                      </ul>
                    </div>
                  </div>
                </Tabs.Content>
              </Tabs.Root>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      )}
    </div>
  );
}
