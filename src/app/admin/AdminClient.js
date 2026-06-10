'use client';

import { useState, useEffect } from 'react';
import { handleSignOut } from '@/app/actions.js';
import Image from 'next/image';
import {
  TrendingUp,
  Users,
  Calendar,
  Trash2,
  Edit3,
  Plus,
  Trash,
  Check,
  X,
  Compass,
  FileText,
  Briefcase,
  Upload,
  RefreshCw,
  LogOut,
  ChevronRight
} from 'lucide-react';

export default function AdminClient({ adminEmail }) {
  // --- States ---
  const [activeTab, setActiveTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [trips, setTrips] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Trip Form States (Used for both Add and Edit)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTripId, setEditingTripId] = useState(null); // null means adding new
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formCategory, setFormCategory] = useState('Heritage');
  const [formPrice, setFormPrice] = useState('');
  const [formCapacity, setFormCapacity] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formImage, setFormImage] = useState('/images/sunset.png');
  const [formItineraries, setFormItineraries] = useState([{ dayNumber: 1, title: '', activities: '' }]);
  const [formInclusions, setFormInclusions] = useState([{ item: '', isExclusion: false }]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formSubmitLoading, setFormSubmitLoading] = useState(false);

  // Filter state for bookings
  const [bookingFilter, setBookingFilter] = useState('ALL');

  // --- Fetch Data ---
  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [resAnalytics, resTrips, resBookings] = await Promise.all([
        fetch('/api/admin/analytics'),
        fetch('/api/admin/trips'),
        fetch('/api/admin/bookings'),
      ]);

      if (!resAnalytics.ok || !resTrips.ok || !resBookings.ok) {
        throw new Error('Gagal mengambil data dari server');
      }

      const dataAnalytics = await resAnalytics.json();
      const dataTrips = await resTrips.json();
      const dataBookings = await resBookings.json();

      setAnalytics(dataAnalytics);
      setTrips(dataTrips);
      setBookings(dataBookings);
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan saat memuat data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // --- Formatters ---
  const formatRupiah = (value) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(value || 0);
  };

  const formatDate = (isoString) => {
    if (!isoString) return '';
    return new Date(isoString).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // --- Image Upload Handler ---
  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingImage(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal mengupload file');
      }

      setFormImage(data.url);
    } catch (err) {
      alert(err.message || 'Gagal mengupload gambar');
    } finally {
      setUploadingImage(false);
    }
  };

  // --- Itinerary and Inclusion Builders ---
  const handleAddItinerary = () => {
    setFormItineraries([...formItineraries, { dayNumber: formItineraries.length + 1, title: '', activities: '' }]);
  };

  const handleRemoveItinerary = (idx) => {
    const updated = formItineraries.filter((_, i) => i !== idx).map((it, i) => ({
      ...it,
      dayNumber: i + 1,
    }));
    setFormItineraries(updated);
  };

  const handleAddInclusion = () => {
    setFormInclusions([...formInclusions, { item: '', isExclusion: false }]);
  };

  const handleRemoveInclusion = (idx) => {
    setFormInclusions(formInclusions.filter((_, i) => i !== idx));
  };

  // --- Open Add/Edit Panel ---
  const handleOpenAdd = () => {
    setEditingTripId(null);
    setFormTitle('');
    setFormDescription('');
    setFormCategory('Heritage');
    setFormPrice('');
    setFormCapacity('');
    setFormStartDate('');
    setFormEndDate('');
    setFormImage('/images/sunset.png');
    setFormItineraries([{ dayNumber: 1, title: '', activities: '' }]);
    setFormInclusions([{ item: '', isExclusion: false }]);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (trip) => {
    setEditingTripId(trip.id);
    setFormTitle(trip.title);
    setFormDescription(trip.description);
    setFormCategory(trip.category);
    setFormPrice(trip.price.toString());
    setFormCapacity(trip.maxCapacity.toString());
    setFormStartDate(trip.startDate.split('T')[0]);
    setFormEndDate(trip.endDate.split('T')[0]);
    setFormImage(trip.bannerImage);
    setFormItineraries(trip.itineraries.length > 0 ? trip.itineraries.map(it => ({
      dayNumber: it.dayNumber,
      title: it.title,
      activities: it.activities
    })) : [{ dayNumber: 1, title: '', activities: '' }]);
    setFormInclusions(trip.inclusions.length > 0 ? trip.inclusions.map(inc => ({
      item: inc.item,
      isExclusion: inc.isExclusion
    })) : [{ item: '', isExclusion: false }]);
    setIsFormOpen(true);
  };

  // --- Submit Trip CRUD ---
  const handleFormSubmit = async (e) => {
    e.preventDefault();

    if (!formTitle || !formDescription || !formPrice || !formCapacity || !formStartDate || !formEndDate) {
      alert('Mohon lengkapi seluruh kolom wajib.');
      return;
    }

    setFormSubmitLoading(true);
    const payload = {
      title: formTitle,
      description: formDescription,
      category: formCategory,
      price: parseFloat(formPrice),
      maxCapacity: parseInt(formCapacity, 10),
      startDate: new Date(formStartDate).toISOString(),
      endDate: new Date(formEndDate).toISOString(),
      bannerImage: formImage,
      itineraries: formItineraries.filter(it => it.title.trim()),
      inclusions: formInclusions.filter(inc => inc.item.trim()),
    };

    try {
      const url = editingTripId ? `/api/admin/trips/${editingTripId}` : '/api/admin/trips';
      const method = editingTripId ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal memproses paket open trip');
      }

      alert(editingTripId ? 'Trip berhasil diperbarui!' : 'Trip baru berhasil ditambahkan!');
      setIsFormOpen(false);
      fetchData(); // Refresh UI
    } catch (err) {
      alert(err.message || 'Terjadi kesalahan sistem');
    } finally {
      setFormSubmitLoading(false);
    }
  };

  // --- Toggle Soft Delete ---
  const handleToggleSoftDelete = async (tripId, isDeleted) => {
    const actionText = isDeleted ? 'mengaktifkan kembali' : 'menghapus (soft delete)';
    if (!confirm(`Apakah Anda yakin ingin ${actionText} paket open trip ini?`)) return;

    try {
      const res = await fetch(`/api/admin/trips/${tripId}`, {
        method: 'DELETE',
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengubah status paket');
      }

      fetchData();
    } catch (err) {
      alert(err.message || 'Gagal memproses penghapusan');
    }
  };

  // --- Admin Booking Status Updates ---
  const handleUpdateBookingStatus = async (bookingCode, newStatus) => {
    const actionText = newStatus === 'PAID' ? 'menyetujui pembayaran lunas untuk' : 'membatalkan';
    if (!confirm(`Apakah Anda yakin ingin ${actionText} pesanan ${bookingCode}?`)) return;

    try {
      const res = await fetch(`/api/bookings/${bookingCode}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentStatus: newStatus }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal mengubah status pemesanan');
      }

      fetchData();
    } catch (err) {
      alert(err.message || 'Gagal memproses aksi');
    }
  };

  // Filtered Bookings list
  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === 'ALL') return true;
    return b.paymentStatus === bookingFilter;
  });

  return (
    <div className="admin-container" style={{ minHeight: '100vh', background: 'var(--color-bg)', paddingBottom: '4rem' }}>
      {/* Floating Header */}
      <header style={{
        background: 'rgba(12, 74, 110, 0.95)',
        color: '#f0f9ff',
        padding: '1rem 2rem',
        position: 'sticky',
        top: '0',
        zIndex: '1000',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        backdropFilter: 'blur(8px)',
        borderBottom: '1px solid rgba(56, 189, 248, 0.2)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Compass size={24} style={{ color: 'var(--color-secondary)' }} />
          <h1 style={{ fontSize: '1.25rem', fontWeight: 'bold', letterSpacing: '0.5px' }}>JogjaAdventure Admin</h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <span style={{ fontSize: '0.85rem', color: 'rgba(240, 249, 255, 0.7)' }}>
            Login: <strong style={{ color: '#ffffff' }}>{adminEmail}</strong>
          </span>
          <button onClick={fetchData} className="btn-icon" style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }} title="Reload Data">
            <RefreshCw size={18} />
          </button>
          <button onClick={handleSignOut} style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: 'rgba(239, 68, 68, 0.2)',
            color: '#fca5a5',
            border: '1px solid rgba(239, 68, 68, 0.4)',
            padding: '0.4rem 0.8rem',
            borderRadius: '6px',
            fontSize: '0.8rem',
            fontWeight: 'bold',
            cursor: 'pointer'
          }}>
            <LogOut size={14} /> Keluar
          </button>
        </div>
      </header>

      <div className="container" style={{ marginTop: '2rem' }}>
        {error && (
          <div style={{ background: '#fef2f2', border: '1px solid #fee2e2', color: '#ef4444', padding: '1rem', borderRadius: '8px', marginBottom: '1.5rem', fontWeight: 'bold' }}>
            ⚠️ Error: {error}
          </div>
        )}

        {/* Analytics Summary Bar */}
        {analytics && (
          <section className="analytics-overview" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '2rem' }}>
            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '15px', borderLeft: '4px solid #10b981' }}>
              <div style={{ background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '12px', borderRadius: '10px' }}>
                <TrendingUp size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Pendapatan Lunas</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 'bold', marginTop: '2px', color: '#065f46' }}>{formatRupiah(analytics.totalRevenue)}</h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '15px', borderLeft: '4px solid var(--color-primary)' }}>
              <div style={{ background: 'rgba(14, 165, 233, 0.1)', color: 'var(--color-primary)', padding: '12px', borderRadius: '10px' }}>
                <Users size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Tiket Terjual</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 'bold', marginTop: '2px', color: 'var(--color-text)' }}>{analytics.totalTicketsSold} Pax</h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '15px', borderLeft: '4px solid var(--color-cta)' }}>
              <div style={{ background: 'rgba(249, 115, 22, 0.1)', color: 'var(--color-cta)', padding: '12px', borderRadius: '10px' }}>
                <FileText size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Total Transaksi</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 'bold', marginTop: '2px', color: 'var(--color-text)' }}>{analytics.totalBookings} Booking</h3>
              </div>
            </div>

            <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '15px', borderLeft: '4px solid #8b5cf6' }}>
              <div style={{ background: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', padding: '12px', borderRadius: '10px' }}>
                <Briefcase size={24} />
              </div>
              <div>
                <span style={{ fontSize: '0.75rem', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>Paket Trip Aktif</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 'bold', marginTop: '2px', color: 'var(--color-text)' }}>{analytics.activeTripsCount} Paket</h3>
              </div>
            </div>
          </section>
        )}

        {/* Tab Navigation */}
        <div className="glass-panel" style={{ padding: '0.5rem', borderRadius: '10px', display: 'flex', gap: '10px', marginBottom: '2rem' }}>
          <button onClick={() => setActiveTab('analytics')} style={{
            flex: '1', padding: '0.75rem 1rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem',
            background: activeTab === 'analytics' ? 'linear-gradient(135deg, #0ea5e9 0%, #0c4a6e 100%)' : 'none',
            color: activeTab === 'analytics' ? '#fff' : 'var(--color-text-muted)'
          }}>
            Okupansi & Ringkasan
          </button>
          <button onClick={() => setActiveTab('trips')} style={{
            flex: '1', padding: '0.75rem 1rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem',
            background: activeTab === 'trips' ? 'linear-gradient(135deg, #0ea5e9 0%, #0c4a6e 100%)' : 'none',
            color: activeTab === 'trips' ? '#fff' : 'var(--color-text-muted)'
          }}>
            Kelola Paket Open Trip ({trips.length})
          </button>
          <button onClick={() => setActiveTab('bookings')} style={{
            flex: '1', padding: '0.75rem 1rem', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '0.9rem',
            background: activeTab === 'bookings' ? 'linear-gradient(135deg, #0ea5e9 0%, #0c4a6e 100%)' : 'none',
            color: activeTab === 'bookings' ? '#fff' : 'var(--color-text-muted)'
          }}>
            Daftar Pemesanan Masuk ({bookings.length})
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '300px', flexDirection: 'column', gap: '15px' }}>
            <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '4px solid rgba(14, 165, 233, 0.2)', borderTopColor: 'var(--color-primary)', animation: 'spin 1s linear infinite' }}></div>
            <p style={{ color: 'var(--color-text-muted)', fontWeight: 'bold' }}>Sedang memuat data dari database...</p>
          </div>
        ) : (
          <>
            {/* TAB: ANALYTICS / OCCUPANCY */}
            {activeTab === 'analytics' && analytics && (
              <section className="glass-panel" style={{ padding: '2rem' }}>
                <h2 style={{ fontSize: '1.25rem', borderBottom: '1px solid rgba(14, 165, 233, 0.1)', paddingBottom: '0.75rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <TrendingUp size={20} style={{ color: 'var(--color-primary)' }} /> Tingkat Okupansi Kursi per Paket Open Trip
                </h2>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  {analytics.tripOccupancy.length === 0 ? (
                    <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: '2rem 0' }}>Belum ada paket wisata aktif terdaftar.</p>
                  ) : (
                    analytics.tripOccupancy.map((trip) => {
                      const isHighOccupancy = trip.occupancyRate >= 80;
                      const isLowSeats = trip.remainingSlots <= 3 && trip.remainingSlots > 0;
                      return (
                        <div key={trip.id} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', padding: '1.25rem', borderRadius: '12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                            <div>
                              <strong style={{ fontSize: '1rem', color: 'var(--color-text)' }}>{trip.title}</strong>
                              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', marginTop: '2px' }}>
                                Kategori: <span style={{ textTransform: 'uppercase', fontWeight: '600' }}>{trip.category}</span>
                              </div>
                            </div>
                            <span style={{ fontSize: '0.9rem', fontWeight: 'bold', color: isHighOccupancy ? '#10b981' : 'var(--color-primary)' }}>
                              {trip.occupancyRate}% Terisi
                            </span>
                          </div>

                          {/* Progress Bar */}
                          <div style={{ width: '100%', height: '10px', background: '#e2e8f0', borderRadius: '9999px', overflow: 'hidden', marginBottom: '8px' }}>
                            <div style={{
                              width: `${trip.occupancyRate}%`, height: '100%', borderRadius: '9999px',
                              background: isHighOccupancy
                                ? 'linear-gradient(90deg, #10b981, #059669)'
                                : 'linear-gradient(90deg, #38bdf8, #0284c7)'
                            }}></div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                            <span>Terjual: <strong>{trip.bookedSlots} Pax</strong></span>
                            <span>Kapasitas: <strong>{trip.maxCapacity} Kursi</strong></span>
                            <span style={{ color: isLowSeats ? 'var(--color-cta)' : 'inherit', fontWeight: isLowSeats ? 'bold' : 'normal' }}>
                              Sisa: <strong>{trip.remainingSlots} Kursi</strong> {isLowSeats && '🚨'}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {/* TAB: TRIPS CRUD */}
            {activeTab === 'trips' && (
              <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Daftar Paket Open Trip Terdaftar</h3>
                  <button onClick={handleOpenAdd} className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '0.6rem 1.25rem' }}>
                    <Plus size={18} /> Tambah Paket Trip Baru
                  </button>
                </div>

                {/* Grid Trips */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {trips.length === 0 ? (
                    <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                      <Compass size={48} style={{ margin: '0 auto 15px', color: 'rgba(14, 165, 233, 0.3)' }} />
                      <p>Belum ada paket trip terdaftar di database.</p>
                    </div>
                  ) : (
                    trips.map((trip) => {
                      const isDeleted = !!trip.deletedAt;
                      return (
                        <div key={trip.id} className="glass-panel" style={{
                          padding: '1.25rem', display: 'grid', gridTemplateColumns: '120px 2fr 1fr', gap: '20px', alignItems: 'center',
                          opacity: isDeleted ? 0.65 : 1, borderLeft: isDeleted ? '4px solid #ef4444' : '4px solid #0ea5e9'
                        }}>
                          {/* Banner Preview */}
                          <div style={{ position: 'relative', height: '80px', borderRadius: '8px', overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                            <Image src={trip.bannerImage || '/images/sunset.png'} alt={trip.title} fill style={{ objectFit: 'cover' }} />
                          </div>

                          {/* Info */}
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <strong style={{ fontSize: '1.1rem' }}>{trip.title}</strong>
                              <span style={{
                                fontSize: '0.65rem', fontWeight: 'bold', padding: '2px 8px', borderRadius: '9999px',
                                background: isDeleted ? '#fee2e2' : '#e0f2fe', color: isDeleted ? '#ef4444' : '#0369a1'
                              }}>
                                {isDeleted ? 'SOFT DELETED' : 'AKTIF'}
                              </span>
                            </div>
                            <p style={{ fontSize: '0.85rem', color: 'var(--color-text-muted)', margin: '4px 0 8px', display: '-webkit-box', WebkitLineClamp: '1', WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {trip.description}
                            </p>
                            <div style={{ display: 'flex', gap: '15px', fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                              <span>Harga: <strong style={{ color: 'var(--color-cta)' }}>{formatRupiah(trip.price)}</strong></span>
                              <span>Kursi: <strong>{trip.remainingSlots}/{trip.maxCapacity}</strong></span>
                              <span>Tanggal: <strong>{formatDate(trip.startDate)} - {formatDate(trip.endDate)}</strong></span>
                            </div>
                          </div>

                          {/* Actions */}
                          <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                            <button onClick={() => handleOpenEdit(trip)} className="btn btn-secondary" style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', gap: '5px', fontSize: '0.8rem' }}>
                              <Edit3 size={14} /> Edit
                            </button>
                            <button
                              onClick={() => handleToggleSoftDelete(trip.id, isDeleted)}
                              style={{
                                border: '1px solid',
                                borderColor: isDeleted ? '#10b981' : '#ef4444',
                                background: 'none',
                                color: isDeleted ? '#10b981' : '#ef4444',
                                padding: '0.5rem 0.8rem',
                                borderRadius: '6px',
                                fontSize: '0.8rem',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px'
                              }}
                            >
                              {isDeleted ? (
                                <>Aktifkan Kembali</>
                              ) : (
                                <><Trash2 size={14} /> Soft Delete</>
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}

            {/* TAB: BOOKINGS LIST */}
            {activeTab === 'bookings' && (
              <section>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <h3 style={{ fontSize: '1.2rem', fontWeight: 'bold' }}>Manajemen Transaksi Pemesanan</h3>
                  {/* Status Filters */}
                  <div style={{ display: 'flex', gap: '8px', background: '#f1f5f9', padding: '4px', borderRadius: '8px' }}>
                    {['ALL', 'PENDING', 'PAID', 'CANCELLED'].map((status) => (
                      <button
                        key={status}
                        onClick={() => setBookingFilter(status)}
                        style={{
                          border: 'none', background: bookingFilter === status ? '#ffffff' : 'none',
                          color: bookingFilter === status ? 'var(--color-text)' : 'var(--color-text-muted)',
                          padding: '0.4rem 0.8rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold',
                          boxShadow: bookingFilter === status ? 'var(--shadow-sm)' : 'none'
                        }}
                      >
                        {status === 'ALL' ? 'Semua' : status}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                  {filteredBookings.length === 0 ? (
                    <div className="glass-panel" style={{ padding: '3rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                      <FileText size={48} style={{ margin: '0 auto 15px', color: 'rgba(14, 165, 233, 0.3)' }} />
                      <p>Tidak ada transaksi pemesanan dengan status tersebut.</p>
                    </div>
                  ) : (
                    filteredBookings.map((booking) => {
                      const statusColors = {
                        PENDING: { bg: 'rgba(249,115,22,0.1)', text: 'var(--color-cta)', border: 'rgba(249,115,22,0.2)' },
                        PAID: { bg: '#d1fae5', text: '#065f46', border: 'rgba(16,185,129,0.2)' },
                        CANCELLED: { bg: '#fee2e2', text: '#ef4444', border: 'rgba(239,68,68,0.2)' }
                      }[booking.paymentStatus] || { bg: '#f1f5f9', text: '#64748b', border: '#e2e8f0' };

                      return (
                        <div key={booking.bookingCode} className="glass-panel" style={{
                          padding: '1.5rem', borderLeft: `5px solid ${statusColors.text}`, display: 'grid',
                          gridTemplateColumns: '1fr auto', gap: '20px', alignItems: 'center'
                        }}>
                          <div>
                            {/* Meta row */}
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                              <strong style={{ letterSpacing: '0.5px', color: 'var(--color-text)' }}>{booking.bookingCode}</strong>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{formatDate(booking.createdAt)}</span>
                              <span style={{
                                background: statusColors.bg, color: statusColors.text, border: `1px solid ${statusColors.border}`,
                                fontSize: '0.75rem', fontWeight: 'bold', padding: '2px 10px', borderRadius: '9999px'
                              }}>
                                {booking.paymentStatus}
                              </span>
                            </div>

                            {/* Trip and Customer Details */}
                            <h4 style={{ fontSize: '1.05rem', margin: '4px 0' }}>{booking.tripTitle}</h4>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px 20px', fontSize: '0.85rem', color: 'var(--color-text-muted)', marginTop: '8px' }}>
                              <div>Pemesan: <strong style={{ color: 'var(--color-text)' }}>{booking.customerName}</strong></div>
                              <div>Email: <strong>{booking.customerEmail}</strong></div>
                              <div>Kontak HP: <strong>{booking.customerPhone}</strong></div>
                              <div>Tiket: <strong>{booking.ticketQuantity} Kursi / Pax</strong></div>
                            </div>
                          </div>

                          <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-end' }}>
                            <div>
                              <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', display: 'block' }}>Total Tagihan</span>
                              <strong style={{ color: 'var(--color-cta)', fontSize: '1.2rem' }}>{formatRupiah(booking.totalPrice)}</strong>
                            </div>

                            {/* Approve / Cancel actions */}
                            <div style={{ display: 'flex', gap: '8px' }}>
                              {booking.paymentStatus === 'PENDING' && (
                                <>
                                  <button
                                    onClick={() => handleUpdateBookingStatus(booking.bookingCode, 'PAID')}
                                    style={{ border: 'none', background: '#10b981', color: '#ffffff', fontSize: '0.75rem', fontWeight: 'bold', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                                  >
                                    Setujui Lunas
                                  </button>
                                  <button
                                    onClick={() => handleUpdateBookingStatus(booking.bookingCode, 'CANCELLED')}
                                    style={{ border: '1px solid #ef4444', background: 'none', color: '#ef4444', fontSize: '0.75rem', fontWeight: 'bold', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                                  >
                                    Batalkan
                                  </button>
                                </>
                              )}
                              {booking.paymentStatus === 'PAID' && (
                                <button
                                  onClick={() => handleUpdateBookingStatus(booking.bookingCode, 'CANCELLED')}
                                  style={{ border: '1px solid #ef4444', background: 'none', color: '#ef4444', fontSize: '0.75rem', fontWeight: 'bold', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer' }}
                                >
                                  Batalkan Tiket
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            )}
          </>
        )}
      </div>

      {/* TRIP ADD / EDIT FORM MODAL OVERLAY */}
      {isFormOpen && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)',
          backdropFilter: 'blur(4px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1200, padding: '20px'
        }}>
          <div className="glass-panel" style={{
            width: '100%', maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto', padding: '2.5rem',
            borderRadius: '16px', border: '1px solid rgba(56, 189, 248, 0.25)', boxShadow: 'var(--shadow-2xl)'
          }}>
            {/* Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(14, 165, 233, 0.1)', paddingBottom: '0.75rem', marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 'bold' }}>
                {editingTripId ? 'Edit Paket Open Trip' : 'Tambah Paket Open Trip Baru'}
              </h3>
              <button onClick={() => setIsFormOpen(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
              <div className="form-group">
                <label className="form-label">Nama/Judul Paket Wisata *</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Contoh: Yogyakarta Cultural Heritage Exploration"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Kategori *</label>
                  <select className="form-input" value={formCategory} onChange={(e) => setFormCategory(e.target.value)}>
                    <option value="Heritage">Heritage</option>
                    <option value="Adventure">Adventure</option>
                    <option value="Nature">Nature</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Kapasitas Maksimal (Seat) *</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Contoh: 15"
                    min="1"
                    value={formCapacity}
                    onChange={(e) => setFormCapacity(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Harga Tiket per Pax (IDR) *</label>
                  <input
                    type="number"
                    className="form-input"
                    placeholder="Contoh: 350000"
                    min="1"
                    value={formPrice}
                    onChange={(e) => setFormPrice(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Gambar Banner Paket *</label>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <input
                      type="text"
                      className="form-input"
                      style={{ flex: '1' }}
                      value={formImage}
                      onChange={(e) => setFormImage(e.target.value)}
                      required
                    />
                    <label style={{
                      display: 'flex', alignItems: 'center', gap: '6px', background: 'var(--color-primary)', color: '#fff',
                      padding: '0.5rem 1rem', borderRadius: '6px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold'
                    }}>
                      <Upload size={14} /> {uploadingImage ? 'Uploading...' : 'Upload File'}
                      <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} disabled={uploadingImage} />
                    </label>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                <div className="form-group">
                  <label className="form-label">Tanggal Mulai *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formStartDate}
                    onChange={(e) => setFormStartDate(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Tanggal Selesai *</label>
                  <input
                    type="date"
                    className="form-input"
                    value={formEndDate}
                    onChange={(e) => setFormEndDate(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Deskripsi Lengkap *</label>
                <textarea
                  className="form-input"
                  rows="4"
                  placeholder="Masukkan penjelasan rincian open trip..."
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }}
                  required
                />
              </div>

              {/* Itineraries builder */}
              <div style={{ borderTop: '1px solid rgba(14, 165, 233, 0.1)', paddingTop: '15px', marginTop: '5px' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Rincian Itinerary Harian</label>
                {formItineraries.map((it, idx) => (
                  <div key={idx} style={{ background: '#f8fafc', padding: '10px', borderRadius: '8px', marginBottom: '8px', position: 'relative', border: '1px solid #e2e8f0' }}>
                    {formItineraries.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItinerary(idx)}
                        style={{ position: 'absolute', top: '5px', right: '5px', background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                      >
                        <X size={16} />
                      </button>
                    )}
                    <div style={{ fontSize: '0.75rem', fontWeight: 'bold', color: 'var(--color-cta)', marginBottom: '5px' }}>HARI {it.dayNumber}</div>
                    <input
                      type="text"
                      placeholder="Judul Hari (contoh: Penjemputan & Candi)"
                      className="form-input"
                      style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', marginBottom: '5px', width: '100%' }}
                      value={it.title}
                      onChange={(e) => {
                        const list = [...formItineraries];
                        list[idx].title = e.target.value;
                        setFormItineraries(list);
                      }}
                      required
                    />
                    <textarea
                      placeholder="Aktivitas di hari ini..."
                      className="form-input"
                      rows="2"
                      style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', width: '100%', resize: 'none', fontFamily: 'inherit' }}
                      value={it.activities}
                      onChange={(e) => {
                        const list = [...formItineraries];
                        list[idx].activities = e.target.value;
                        setFormItineraries(list);
                      }}
                      required
                    />
                  </div>
                ))}
                <button type="button" onClick={handleAddItinerary} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', width: '100%' }}>
                  + Tambah Hari Itinerary
                </button>
              </div>

              {/* Inclusions builder */}
              <div style={{ borderTop: '1px solid rgba(14, 165, 233, 0.1)', paddingTop: '15px', marginTop: '5px' }}>
                <label className="form-label" style={{ display: 'block', marginBottom: '8px', fontWeight: 'bold' }}>Fasilitas Wisata (Inclusions / Exclusions)</label>
                {formInclusions.map((inc, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: '8px', marginBottom: '5px', alignItems: 'center' }}>
                    <select
                      className="form-input"
                      style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', width: '90px' }}
                      value={inc.isExclusion ? 'exclude' : 'include'}
                      onChange={(e) => {
                        const list = [...formInclusions];
                        list[idx].isExclusion = e.target.value === 'exclude';
                        setFormInclusions(list);
                      }}
                    >
                      <option value="include">Include</option>
                      <option value="exclude">Exclude</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Nama fasilitas (contoh: Driver & Jeep Merapi)"
                      className="form-input"
                      style={{ padding: '0.4rem 0.6rem', fontSize: '0.85rem', flex: '1' }}
                      value={inc.item}
                      onChange={(e) => {
                        const list = [...formInclusions];
                        list[idx].item = e.target.value;
                        setFormInclusions(list);
                      }}
                      required
                    />
                    {formInclusions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveInclusion(idx)}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer' }}
                      >
                        <Trash size={16} />
                      </button>
                    )}
                  </div>
                ))}
                <button type="button" onClick={handleAddInclusion} className="btn btn-secondary" style={{ padding: '0.4rem 1rem', fontSize: '0.8rem', width: '100%' }}>
                  + Tambah Item Fasilitas
                </button>
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', gap: '12px', marginTop: '1.5rem', borderTop: '1px solid rgba(14, 165, 233, 0.1)', paddingTop: '1.5rem' }}>
                <button type="button" onClick={() => setIsFormOpen(false)} className="btn btn-secondary" style={{ flex: '1' }}>
                  Batal
                </button>
                <button type="submit" className="btn btn-cta" style={{ flex: '1', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }} disabled={formSubmitLoading}>
                  {formSubmitLoading ? 'Menyimpan...' : 'Simpan ke Database'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Global CSS for spinner animation */}
      <style jsx global>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
