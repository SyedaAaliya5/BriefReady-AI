import { Outlet } from 'react-router-dom';
import { Navbar, Footer } from '../components';

/**
 * Shared application shell wrapping top navigation, routed content, and footer.
 */
export function RootLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-surface-canvas text-navy-900">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
