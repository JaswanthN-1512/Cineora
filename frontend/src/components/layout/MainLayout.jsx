import { Navbar } from './Navbar';
import { Footer } from './Footer';

export function MainLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#0B0D17] text-[#F8FAFC]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
