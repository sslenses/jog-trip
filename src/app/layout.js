import "./globals.css";
import { auth } from "../auth.js";
import { handleSignOut } from "./actions.js";

export const metadata = {
  title: "JogjaAdventure | Premium Open Trip Yogyakarta",
  description: "Temukan dan pesan paket open trip terbaik di Yogyakarta dengan fasilitas lengkap, itinerary detail, dan pembayaran instan QRIS.",
  keywords: "open trip jogja, wisata yogyakarta, liburan jogja, heritage tour jogja, lava tour merapi, pantai gunungkidul",
};

export default async function RootLayout({ children }) {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";

  return (
    <html lang="id">
      <body>
        {/* Floating Navbar */}
        <header className="navbar">
          <a href="/" className="logo">
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-compass"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            <span>JogjaAdventure</span>
          </a>
          <nav>
            <ul className="nav-links">
              <li><a href="/" className="nav-link">Beranda</a></li>
              <li><a href="/#explore" className="nav-link">Cari Trip</a></li>
              {isAdmin && (
                <li><a href="/admin" className="nav-link">Admin Panel</a></li>
              )}
            </ul>
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)' }}>
            {session ? (
              <form action={handleSignOut}>
                <button type="submit" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>Keluar</button>
              </form>
            ) : (
              <a href="/login" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>Masuk</a>
            )}
            <a href="/#explore" className="btn btn-cta" style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>Pesan Sekarang</a>
          </div>
        </header>

        {/* Main Content Area */}
        <main style={{ marginTop: '100px' }}>
          {children}
        </main>

        {/* Footer */}
        <footer className="footer">
          <div className="container">
            <div className="footer-grid">
              <div>
                <div className="logo" style={{ color: '#ffffff' }}>
                  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-compass" style={{ color: '#f97316' }}><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
                  <span>JogjaAdventure</span>
                </div>
                <p className="footer-col-desc">
                  Pelopor perjalanan open trip premium di Yogyakarta. Kami menghadirkan petualangan seru dengan menyatukan keindahan alam, warisan budaya, dan kenyamanan tanpa kompromi.
                </p>
              </div>
              <div>
                <h4 className="footer-title">Tautan Cepat</h4>
                <ul className="footer-links">
                  <li><a href="/" className="footer-link">Beranda</a></li>
                  <li><a href="/#explore" className="footer-link">Destinasi Populer</a></li>
                  <li><a href="/admin" className="footer-link">Admin Dashboard</a></li>
                </ul>
              </div>
              <div>
                <h4 className="footer-title">Kontak Kami</h4>
                <ul className="footer-links" style={{ color: 'rgba(240, 249, 255, 0.7)', fontSize: '0.9rem' }}>
                  <li>📍 Jl. Malioboro No. 42, Yogyakarta</li>
                  <li>📞 +62 812-3456-7890</li>
                  <li>✉️ info@jogjaadventure.com</li>
                </ul>
              </div>
            </div>
            <div className="footer-bottom">
              <p>&copy; {new Date().getFullYear()} JogjaAdventure. Hak Cipta Dilindungi.</p>
              <p>Made with ❤️ in Yogyakarta</p>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
