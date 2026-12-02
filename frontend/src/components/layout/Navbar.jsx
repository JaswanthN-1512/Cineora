import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Clapperboard,
  Film,
  Building2,
  CalendarClock,
  Search,
  MapPin,
  Ticket,
  User,
  Menu,
  X,
  ChevronDown,
  Home,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';
import { useCity } from '../../context/CityContext';
import { useAuth } from '../../context/AuthContext';
import { Modal } from '../common/Modal';
import { Button } from '../common/UI';

const NAV_LINKS = [
  { to: '/movies', label: 'Movies', icon: Film },
  { to: '/cinemas', label: 'Cinemas', icon: Building2 },
  { to: '/coming-soon', label: 'Coming Soon', icon: CalendarClock },
  { to: '/search', label: 'Search', icon: Search },
];

export function Navbar() {
  const { selectedCity, setSelectedCity, cities } = useCity();
  const { user, isAuthenticated, logout } = useAuth();
  const [cityModalOpen, setCityModalOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
    setMobileMenuOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors px-3 py-2 rounded-lg ${
      isActive
        ? 'text-white bg-[#1C2231] border border-[#30384A]'
        : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1C2231]/60'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b border-[#30384A]/80 bg-[#0B0D17]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] flex items-center justify-center shadow-md shadow-[#8B5CF6]/20 group-hover:scale-105 transition-transform">
              <Clapperboard className="h-5 w-5 text-white" />
            </div>
            <div className="leading-none">
              <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC] block">
                CINEORA
              </span>
              <span className="text-[10px] text-[#94A3B8] hidden sm:block">
                Your Movie. Your Seat. Your View.
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {NAV_LINKS.map((item) => (
              <NavLink key={item.to} to={item.to} className={navLinkClass}>
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop Quick Search */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex items-center relative flex-1 max-w-xs"
          >
            <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies, cinemas..."
              aria-label="Search movies and cinemas"
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-xl bg-[#141824] border border-[#30384A] text-[#F8FAFC] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
            />
          </form>

          {/* Right Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* City Selector */}
            <button
              type="button"
              onClick={() => setCityModalOpen(true)}
              aria-label="Select city"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141824] border border-[#30384A] hover:border-[#8B5CF6]/60 text-sm text-[#F8FAFC] transition-colors cursor-pointer"
            >
              <MapPin className="h-4 w-4 text-[#EC4899]" />
              <span className="max-w-[90px] truncate">{selectedCity}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#94A3B8]" />
            </button>

            {/* Desktop Account Links */}
            <div className="hidden lg:flex items-center gap-1.5">
              {isAuthenticated && user?.role === 'theatre_manager' && (
                <NavLink to="/manager" className={navLinkClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <LayoutDashboard className="h-4 w-4 text-[#8B5CF6]" />
                    Manager
                  </span>
                </NavLink>
              )}
              {isAuthenticated && user?.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <span className="inline-flex items-center gap-1.5">
                    <LayoutDashboard className="h-4 w-4 text-[#EC4899]" />
                    Admin
                  </span>
                </NavLink>
              )}
              <NavLink to="/my-bookings" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <Ticket className="h-4 w-4" />
                  My Bookings
                </span>
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5">
                  <User className="h-4 w-4" />
                  {isAuthenticated ? user.full_name.split(' ')[0] : 'Profile'}
                </span>
              </NavLink>
              {isAuthenticated ? (
                <Button size="sm" variant="secondary" onClick={logout}>
                  <LogOut className="h-4 w-4" />
                  Logout
                </Button>
              ) : (
                <Link to="/login">
                  <Button size="sm" variant="primary">
                    Login / Sign Up
                  </Button>
                </Link>
              )}
            </div>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 rounded-xl bg-[#141824] border border-[#30384A] text-[#F8FAFC] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-[#30384A] bg-[#141824] px-4 py-4 space-y-3">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="h-4 w-4 text-[#94A3B8] absolute left-3 top-2.5" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies, cinemas..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-[#0B0D17] border border-[#30384A] text-[#F8FAFC] placeholder-[#94A3B8]"
              />
            </form>
            <div className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#1C2231] text-sm text-[#F8FAFC]"
                  >
                    <Icon className="h-4 w-4 text-[#8B5CF6]" />
                    {item.label}
                  </Link>
                );
              })}
              <Link
                to="/my-bookings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#1C2231] text-sm text-[#F8FAFC]"
              >
                <Ticket className="h-4 w-4 text-[#10B981]" />
                My Bookings
              </Link>
              <Link
                to="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-[#1C2231] text-sm text-[#F8FAFC]"
              >
                <User className="h-4 w-4 text-[#EC4899]" />
                Profile
              </Link>
            </div>
            {isAuthenticated ? (
              <Button
                className="w-full"
                variant="secondary"
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
              >
                <LogOut className="h-4 w-4" />
                Logout ({user.full_name})
              </Button>
            ) : (
              <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="block">
                <Button className="w-full">Login / Sign Up</Button>
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0B0D17]/95 backdrop-blur-md border-t border-[#30384A] px-2 py-1.5 flex items-center justify-around"
      >
        {[
          { to: '/', label: 'Home', icon: Home },
          { to: '/movies', label: 'Movies', icon: Film },
          { to: '/cinemas', label: 'Cinemas', icon: Building2 },
          { to: '/my-bookings', label: 'Bookings', icon: Ticket },
          { to: '/profile', label: 'Profile', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium ${
                  isActive ? 'text-[#8B5CF6]' : 'text-[#94A3B8]'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* City Selector Modal */}
      <Modal
        isOpen={cityModalOpen}
        onClose={() => setCityModalOpen(false)}
        title="Select Your City"
        maxWidth="max-w-lg"
      >
        <p className="text-sm text-[#94A3B8] mb-4">
          Choose a demonstration city to discover cinemas and showtimes near you.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {cities.map((city) => {
            const active = city === selectedCity;
            return (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setSelectedCity(city);
                  setCityModalOpen(false);
                }}
                className={`flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-white'
                    : 'bg-[#1C2231] border-[#30384A] text-[#94A3B8] hover:text-white hover:border-[#8B5CF6]/50'
                }`}
              >
                <MapPin className={`h-4 w-4 ${active ? 'text-[#EC4899]' : 'text-[#94A3B8]'}`} />
                {city}
              </button>
            );
          })}
        </div>
      </Modal>
    </>
  );
}
