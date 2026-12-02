import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { MainLayout } from './components/layout/MainLayout';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { HomePage } from './pages/public/HomePage';
import { MoviesPage } from './pages/public/MoviesPage';
import { MovieDetailsPage } from './pages/public/MovieDetailsPage';
import { ComingSoonPage } from './pages/public/ComingSoonPage';
import { CinemasPage } from './pages/public/CinemasPage';
import { TheatreDetailsPage } from './pages/public/TheatreDetailsPage';
import { SelectShowtimePage } from './pages/customer/SelectShowtimePage';
import { SeatSelectionPage } from './pages/customer/SeatSelectionPage';
import { SeatVisionPage } from './pages/customer/SeatVisionPage';
import { CheckoutPage } from './pages/customer/CheckoutPage';
import { PaymentPage } from './pages/customer/PaymentPage';
import { BookingConfirmationPage } from './pages/customer/BookingConfirmationPage';
import { MyBookingsPage } from './pages/customer/MyBookingsPage';
import { TicketDetailsPage } from './pages/customer/TicketDetailsPage';
import { ManagerDashboardPage } from './pages/manager/ManagerDashboardPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { SearchPage } from './pages/public/SearchPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ProfilePage } from './pages/customer/ProfilePage';
import { PlaceholderPage } from './pages/public/PlaceholderPage';

export default function App() {
  return (
    <AuthProvider>
      <CityProvider>
        <BrowserRouter>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/movies" element={<MoviesPage />} />
              <Route path="/movies/:id" element={<MovieDetailsPage />} />
              <Route path="/movies/:id/showtimes" element={<SelectShowtimePage />} />
              <Route path="/coming-soon" element={<ComingSoonPage />} />
              <Route path="/cinemas" element={<CinemasPage />} />
              <Route path="/cinemas/:id" element={<TheatreDetailsPage />} />
              <Route path="/shows/:showId/seats" element={<SeatSelectionPage />} />
              <Route path="/shows/:showId/seatvision" element={<SeatVisionPage />} />
              <Route
                path="/checkout/:showId"
                element={
                  <ProtectedRoute>
                    <CheckoutPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/payment/:bookingId"
                element={
                  <ProtectedRoute>
                    <PaymentPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/booking-confirmation/:bookingId"
                element={
                  <ProtectedRoute>
                    <BookingConfirmationPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tickets/:ticketId"
                element={
                  <ProtectedRoute>
                    <TicketDetailsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/manager"
                element={
                  <ProtectedRoute allowedRoles={['theatre_manager', 'admin']}>
                    <ManagerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/about"
                element={
                  <PlaceholderPage
                    title="About Cineora"
                    description="Your Movie. Your Seat. Your View. Powered by Cineora SeatVision."
                  />
                }
              />
              <Route
                path="/help"
                element={
                  <PlaceholderPage
                    title="Help & Support"
                    description="Frequently asked questions about SeatVision, temporary seat holds, and QR tickets."
                  />
                }
              />
              <Route
                path="/terms"
                element={
                  <PlaceholderPage
                    title="Terms of Service"
                    description="Cineora demonstration platform terms."
                  />
                }
              />
              <Route
                path="/privacy"
                element={
                  <PlaceholderPage
                    title="Privacy Policy"
                    description="Cineora demonstration platform privacy notice."
                  />
                }
              />
              <Route
                path="*"
                element={
                  <PlaceholderPage
                    title="Page Not Found"
                    description="The requested page could not be found."
                  />
                }
              />
            </Routes>
          </MainLayout>
        </BrowserRouter>
      </CityProvider>
    </AuthProvider>
  );
}
