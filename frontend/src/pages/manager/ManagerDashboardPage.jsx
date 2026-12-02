import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  LayoutDashboard,
  Monitor,
  CalendarPlus,
  QrCode,
  Ticket,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import {
  fetchManagerTheatres,
  fetchTheatreAnalytics,
  fetchTheatreBookings,
  fetchTheatreShows,
  createScreen,
  createManagerShow,
} from '../../api/manager';
import { fetchTheatreDetails, formatShowDate, formatShowTime } from '../../api/theatres';
import { fetchNowShowingMovies } from '../../api/movies';
import { verifyTicket } from '../../api/payments';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

const TABS = [
  { id: 'overview', label: 'Analytics', icon: LayoutDashboard },
  { id: 'screens', label: 'Screens & Layout', icon: Monitor },
  { id: 'shows', label: 'Showtimes', icon: CalendarPlus },
  { id: 'bookings', label: 'Bookings', icon: Ticket },
  { id: 'verify', label: 'Ticket Scanner', icon: QrCode },
];

export function ManagerDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [selectedTheatreId, setSelectedTheatreId] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');
  const queryClient = useQueryClient();

  // New Screen Form State
  const [screenName, setScreenName] = useState('');
  const [rowCount, setRowCount] = useState(8);
  const [seatsPerRow, setSeatsPerRow] = useState(12);

  // New Show Form State
  const [showMovieId, setShowMovieId] = useState('');
  const [showScreenId, setShowScreenId] = useState('');
  const [showStartTime, setShowStartTime] = useState('');
  const [showFormat, setShowFormat] = useState('2D');

  const { data: theatres, isLoading: loadingTheatres } = useQuery({
    queryKey: ['manager-theatres'],
    queryFn: fetchManagerTheatres,
  });

  useEffect(() => {
    if (theatres?.length && !selectedTheatreId) {
      setSelectedTheatreId(String(theatres[0].id));
    }
  }, [theatres, selectedTheatreId]);

  const activeId = selectedTheatreId ? Number(selectedTheatreId) : null;

  const { data: analytics } = useQuery({
    queryKey: ['manager-analytics', activeId],
    queryFn: () => fetchTheatreAnalytics(activeId),
    enabled: Boolean(activeId),
  });

  const { data: theatreDetail } = useQuery({
    queryKey: ['theatre', activeId],
    queryFn: () => fetchTheatreDetails(activeId),
    enabled: Boolean(activeId),
  });

  const { data: theatreShows } = useQuery({
    queryKey: ['manager-shows', activeId],
    queryFn: () => fetchTheatreShows(activeId),
    enabled: Boolean(activeId) && tab === 'shows',
  });

  const { data: theatreBookings } = useQuery({
    queryKey: ['manager-bookings', activeId],
    queryFn: () => fetchTheatreBookings(activeId),
    enabled: Boolean(activeId) && tab === 'bookings',
  });

  const { data: movies } = useQuery({
    queryKey: ['movies', 'now-showing'],
    queryFn: () => fetchNowShowingMovies(),
    enabled: tab === 'shows',
  });

  const createScreenMutation = useMutation({
    mutationFn: (payload) => createScreen(activeId, payload),
    onSuccess: () => {
      setScreenName('');
      setStatusMsg('Screen created with SeatVision coordinates.');
      queryClient.invalidateQueries({ queryKey: ['theatre', activeId] });
    },
    onError: (err) => setStatusMsg(err.response?.data?.detail || 'Failed to create screen.'),
  });

  const createShowMutation = useMutation({
    mutationFn: createManagerShow,
    onSuccess: () => {
      setStatusMsg('Showtime scheduled successfully.');
      queryClient.invalidateQueries({ queryKey: ['manager-shows', activeId] });
      queryClient.invalidateQueries({ queryKey: ['manager-analytics', activeId] });
    },
    onError: (err) => setStatusMsg(err.response?.data?.detail || 'Failed to schedule showtime.'),
  });

  const handleVerifySubmit = async (e) => {
    e.preventDefault();
    if (!scanInput.trim()) return;
    setScanResult(null);
    try {
      const res = await verifyTicket(scanInput.trim());
      setScanResult(res);
    } catch (err) {
      setScanResult({
        valid: false,
        result: 'error',
        message: err.response?.data?.detail || 'Verification failed.',
      });
    }
  };

  if (loadingTheatres) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Theatre Manager Dashboard</h1>
          <p className="text-sm text-[#94A3B8]">
            Manage assigned theatres, SeatVision screens, showtimes, and ticket verification.
          </p>
        </div>

        {theatres?.length > 0 && (
          <select
            aria-label="Select assigned theatre"
            value={selectedTheatreId}
            onChange={(e) => setSelectedTheatreId(e.target.value)}
            className="px-3.5 py-2 rounded-xl bg-[#141824] border border-[#30384A] text-sm text-[#F8FAFC]"
          >
            {theatres.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.city_name})
              </option>
            ))}
          </select>
        )}
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-[#141824] border border-[#8B5CF6]/40 text-xs text-[#F8FAFC]">
          {statusMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#30384A] pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#8B5CF6] text-white'
                  : 'bg-[#141824] text-[#94A3B8] hover:text-white border border-[#30384A]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Overview & Analytics */}
      {tab === 'overview' && analytics && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-5">
              <p className="text-xs text-[#94A3B8]">Scheduled Shows</p>
              <p className="text-2xl font-extrabold text-[#F8FAFC] mt-1">{analytics.total_shows}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs text-[#94A3B8]">Tickets Sold</p>
              <p className="text-2xl font-extrabold text-[#10B981] mt-1">{analytics.tickets_sold}</p>
            </Card>
            <Card className="p-5">
              <p className="text-xs text-[#94A3B8]">Avg Occupancy</p>
              <p className="text-2xl font-extrabold text-[#A78BFA] mt-1">
                {analytics.average_occupancy_percent}%
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-xs text-[#94A3B8]">Simulated Revenue</p>
              <p className="text-2xl font-extrabold text-[#EC4899] mt-1">
                ₹{analytics.simulated_revenue.toFixed(0)}
              </p>
            </Card>
          </div>

          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#F8FAFC]">Show Occupancy (%)</h2>
              <Badge variant="accent">Simulated Transaction Data</Badge>
            </div>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.shows}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#30384A" />
                  <XAxis dataKey="movie_title" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#141824',
                      borderColor: '#30384A',
                      color: '#F8FAFC',
                    }}
                  />
                  <Bar dataKey="occupancy_percent" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Screens */}
      {tab === 'screens' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Add New Screen</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createScreenMutation.mutate({
                  name: screenName,
                  row_count: Number(rowCount),
                  seats_per_row: Number(seatsPerRow),
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Screen Name</label>
                <input
                  required
                  value={screenName}
                  onChange={(e) => setScreenName(e.target.value)}
                  placeholder="Screen 3 - Dolby"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1">Rows</label>
                  <input
                    type="number"
                    min={2}
                    max={18}
                    value={rowCount}
                    onChange={(e) => setRowCount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#94A3B8] mb-1">Seats / Row</label>
                  <input
                    type="number"
                    min={4}
                    max={24}
                    value={seatsPerRow}
                    onChange={(e) => setSeatsPerRow(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                  />
                </div>
              </div>
              <Button type="submit" disabled={createScreenMutation.isPending} className="w-full">
                Create SeatVision Screen
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-7 space-y-3">
            {theatreDetail?.screens?.map((s) => (
              <Card key={s.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#F8FAFC]">{s.name}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {s.seating_capacity} Seats ({s.row_count} × {s.seats_per_row}) • Screen{' '}
                    {s.screen_width}m × {s.screen_height}m
                  </p>
                </div>
                <Badge variant="success">Active</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Showtimes */}
      {tab === 'shows' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Schedule Showtime</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const selectedMovie = movies?.find((m) => m.id === Number(showMovieId));
                createShowMutation.mutate({
                  movie_id: Number(showMovieId),
                  theatre_id: activeId,
                  screen_id: Number(showScreenId),
                  start_time: new Date(showStartTime).toISOString(),
                  language: selectedMovie?.original_language || 'English',
                  format: showFormat,
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Movie</label>
                <select
                  required
                  value={showMovieId}
                  onChange={(e) => setShowMovieId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  <option value="">Select Movie...</option>
                  {movies?.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.original_language})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Screen</label>
                <select
                  required
                  value={showScreenId}
                  onChange={(e) => setShowScreenId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  <option value="">Select Screen...</option>
                  {theatreDetail?.screens?.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Start Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={showStartTime}
                  onChange={(e) => setShowStartTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#94A3B8] mb-1">Format</label>
                <select
                  value={showFormat}
                  onChange={(e) => setShowFormat(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  <option value="2D">2D</option>
                  <option value="3D">3D</option>
                  <option value="Dolby Atmos">Dolby Atmos</option>
                </select>
              </div>
              <Button type="submit" disabled={createShowMutation.isPending} className="w-full">
                Create Showtime
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-7 space-y-3">
            {theatreShows?.map((s) => (
              <Card key={s.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#F8FAFC]">{s.movie_title}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {s.screen_name} • {formatShowDate(s.start_time, s.timezone)}{' '}
                    {formatShowTime(s.start_time, s.timezone)} • {s.format}
                  </p>
                </div>
                <Badge variant="accent">{s.status}</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Bookings */}
      {tab === 'bookings' && (
        <div className="space-y-3">
          {!theatreBookings?.length ? (
            <Card className="p-8 text-center text-sm text-[#94A3B8]">No bookings yet.</Card>
          ) : (
            theatreBookings.map((b) => (
              <Card key={b.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-[#A78BFA]">{b.booking_code}</p>
                  <p className="font-bold text-[#F8FAFC]">{b.movie_title}</p>
                  <p className="text-xs text-[#94A3B8]">
                    Seats: {b.seats.map((s) => s.seat_code).join(', ')} • ₹{b.total_amount.toFixed(2)}
                  </p>
                </div>
                <Badge variant={b.status === 'confirmed' ? 'success' : 'accent'}>{b.status}</Badge>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Ticket Verification */}
      {tab === 'verify' && (
        <Card className="max-w-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-[#F8FAFC]">Verify & Admit Ticket</h2>
          <p className="text-xs text-[#94A3B8]">
            Enter a ticket code (e.g. TKT-...) or scanned QR token to validate and prevent duplicate entry.
          </p>
          <form onSubmit={handleVerifySubmit} className="flex gap-2">
            <input
              value={scanInput}
              onChange={(e) => setScanInput(e.target.value)}
              placeholder="Enter ticket code or QR token..."
              className="flex-1 px-3.5 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
            />
            <Button type="submit">Verify</Button>
          </form>

          {scanResult && (
            <div
              className={`p-4 rounded-xl border text-sm space-y-1 ${
                scanResult.valid
                  ? 'bg-[#10B981]/15 border-[#10B981]/40 text-[#10B981]'
                  : 'bg-[#EC4899]/15 border-[#EC4899]/40 text-[#F472B6]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {scanResult.valid ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                <span>{scanResult.message}</span>
              </div>
              {scanResult.ticket && (
                <p className="text-xs text-[#F8FAFC]">
                  {scanResult.ticket.movie_title} • Seats: {scanResult.ticket.seats.join(', ')}
                </p>
              )}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
