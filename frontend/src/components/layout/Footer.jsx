import { Link } from 'react-router-dom';
import { Clapperboard, Globe, Mail, ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#30384A] bg-[#141824] mt-16 pb-20 lg:pb-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] flex items-center justify-center">
                <Clapperboard className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC]">
                CINEORA
              </span>
            </Link>
            <p className="text-sm text-[#94A3B8] leading-relaxed">
              Your Movie. Your Seat. Your View. Preview your 3D cinema perspective with SeatVision before you book.
            </p>
            <div className="inline-flex items-center gap-1.5 text-xs text-[#10B981]">
              <ShieldCheck className="h-4 w-4" />
              Simulated demo platform — no real payments processed
            </div>
          </div>

          {/* Explore */}
          <div>
            <h4 className="text-sm font-semibold text-[#F8FAFC] mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li><Link to="/movies" className="hover:text-white transition-colors">Now Showing</Link></li>
              <li><Link to="/coming-soon" className="hover:text-white transition-colors">Coming Soon</Link></li>
              <li><Link to="/cinemas" className="hover:text-white transition-colors">Cinemas</Link></li>
              <li><Link to="/search" className="hover:text-white transition-colors">Search</Link></li>
            </ul>
          </div>

          {/* Company & Support */}
          <div>
            <h4 className="text-sm font-semibold text-[#F8FAFC] mb-3">Cineora</h4>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li><Link to="/about" className="hover:text-white transition-colors">About Cineora</Link></li>
              <li><Link to="/help" className="hover:text-white transition-colors">Help & FAQ</Link></li>
              <li><Link to="/terms" className="hover:text-white transition-colors">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-sm font-semibold text-[#F8FAFC] mb-3">Contact</h4>
            <ul className="space-y-2 text-sm text-[#94A3B8]">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-[#8B5CF6]" />
                <span>support@cineora.demo</span>
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[#EC4899]" />
                <span>Chennai • Bengaluru • Hyderabad • Mumbai</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#30384A] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#94A3B8]">
          <p>© {new Date().getFullYear()} Cineora. Demonstration Movie Ticket & 3D SeatVision Platform.</p>
          <p>Showtimes, theatres, and payments are simulated for demonstration.</p>
        </div>
      </div>
    </footer>
  );
}
