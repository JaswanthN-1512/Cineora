import { useState } from 'react';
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
  ShieldCheck,
  Film,
  Building2,
  Users,
  CreditCard,
  History,
} from 'lucide-react';
import {
  fetchAdminOverview,
  fetchAdminBookings,
  fetchAdminUsers,
  fetchAdminPayments,
  fetchAdminAuditLogs,
  adminCreateMovie,
  adminCreateTheatre,
  adminAssignManager,
  updateUserRole,
  updateUserStatus,
} from '../../api/admin';
import { fetchMovies } from '../../api/movies';
import { fetchTheatres } from '../../api/theatres';
import { CITIES } from '../../context/CityContext';
import { LANGUAGES } from '../../data/demoShowcase';
import { Badge, Button, Card, Skeleton } from '../../components/common/UI';

const TABS = [
  { id: 'overview', label: 'Analytics', icon: ShieldCheck },
  { id: 'movies', label: 'Movies', icon: Film },
  { id: 'theatres', label: 'Theatres & Managers', icon: Building2 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'payments', label: 'Bookings & Payments', icon: CreditCard },
  { id: 'audit', label: 'Audit Logs', icon: History },
];

export function AdminDashboardPage() {
  const [tab, setTab] = useState('overview');
  const [statusMsg, setStatusMsg] = useState('');
  const queryClient = useQueryClient();

  // Movie form
  const [movieTitle, setMovieTitle] = useState('');
  const [movieSynopsis, setMovieSynopsis] = useState('');
  const [movieLanguage, setMovieLanguage] = useState('English');
  const [movieDirector, setMovieDirector] = useState('');
  const [movieDuration, setMovieDuration] = useState(130);

  // Theatre form
  const [theatreName, setTheatreName] = useState('');
  const [theatreCity, setTheatreCity] = useState('Chennai');
  const [theatreArea, setTheatreArea] = useState('');
  const [theatreAddress, setTheatreAddress] = useState('');

  // Assign Manager form
  const [assignTheatreId, setAssignTheatreId] = useState('');
  const [assignUserId, setAssignUserId] = useState('');

  const { data: overview, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: fetchAdminOverview,
  });

  const { data: moviesData } = useQuery({
    queryKey: ['movies', 'admin'],
    queryFn: () => fetchMovies({ page_size: 30 }),
    enabled: tab === 'movies',
  });

  const { data: theatres } = useQuery({
    queryKey: ['theatres', 'admin'],
    queryFn: () => fetchTheatres(),
    enabled: tab === 'theatres',
  });

  const { data: users } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAdminUsers,
    enabled: tab === 'users' || tab === 'theatres',
  });

  const { data: bookings } = useQuery({
    queryKey: ['admin-bookings'],
    queryFn: fetchAdminBookings,
    enabled: tab === 'payments',
  });

  const { data: payments } = useQuery({
    queryKey: ['admin-payments'],
    queryFn: fetchAdminPayments,
    enabled: tab === 'payments',
  });

  const { data: auditLogs } = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: fetchAdminAuditLogs,
    enabled: tab === 'audit',
  });

  const createMovieMutation = useMutation({
    mutationFn: adminCreateMovie,
    onSuccess: () => {
      setMovieTitle('');
      setMovieSynopsis('');
      setMovieDirector('');
      setStatusMsg('Movie created.');
      queryClient.invalidateQueries({ queryKey: ['movies'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setStatusMsg(err.response?.data?.detail || 'Failed to create movie.'),
  });

  const createTheatreMutation = useMutation({
    mutationFn: adminCreateTheatre,
    onSuccess: () => {
      setTheatreName('');
      setTheatreArea('');
      setTheatreAddress('');
      setStatusMsg('Theatre created.');
      queryClient.invalidateQueries({ queryKey: ['theatres'] });
      queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
    },
    onError: (err) => setStatusMsg(err.response?.data?.detail || 'Failed to create theatre.'),
  });

  const assignManagerMutation = useMutation({
    mutationFn: ({ tId, uId }) => adminAssignManager(tId, uId),
    onSuccess: (res) => setStatusMsg(res.message),
    onError: (err) => setStatusMsg(err.response?.data?.detail || 'Assignment failed.'),
  });

  const roleMutation = useMutation({
    mutationFn: ({ userId, role }) => updateUserRole(userId, role),
    onSuccess: () => {
      setStatusMsg('User role updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({ userId, isActive }) => updateUserStatus(userId, isActive),
    onSuccess: () => {
      setStatusMsg('User status updated.');
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
    },
  });

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold text-[#F8FAFC]">Platform Administrator Dashboard</h1>
        <p className="text-sm text-[#94A3B8] mt-1">
          Manage movies, theatres, manager assignments, users, simulated revenue, and audit logs.
        </p>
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

      {/* Analytics Overview */}
      {tab === 'overview' && overview && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <Card className="p-4">
              <p className="text-xs text-[#94A3B8]">Users</p>
              <p className="text-2xl font-extrabold text-[#F8FAFC] mt-1">{overview.total_users}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[#94A3B8]">Movies</p>
              <p className="text-2xl font-extrabold text-[#F8FAFC] mt-1">{overview.total_movies}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[#94A3B8]">Theatres</p>
              <p className="text-2xl font-extrabold text-[#F8FAFC] mt-1">{overview.total_theatres}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[#94A3B8]">Shows</p>
              <p className="text-2xl font-extrabold text-[#F8FAFC] mt-1">{overview.total_shows}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[#94A3B8]">Tickets Sold</p>
              <p className="text-2xl font-extrabold text-[#10B981] mt-1">{overview.tickets_sold}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-[#94A3B8]">Simulated Revenue</p>
              <p className="text-2xl font-extrabold text-[#EC4899] mt-1">
                ₹{overview.simulated_revenue.toFixed(0)}
              </p>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#F8FAFC]">Popular Movies (Simulated Revenue)</h2>
                <Badge variant="accent">Demo Data</Badge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.popular_movies}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#30384A" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#141824', borderColor: '#30384A', color: '#F8FAFC' }}
                    />
                    <Bar dataKey="simulated_revenue" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#F8FAFC]">Popular Theatres (Bookings)</h2>
                <Badge variant="pink">Simulated</Badge>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={overview.popular_theatres}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#30384A" />
                    <XAxis dataKey="name" stroke="#94A3B8" fontSize={11} />
                    <YAxis stroke="#94A3B8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#141824', borderColor: '#30384A', color: '#F8FAFC' }}
                    />
                    <Bar dataKey="bookings_count" fill="#EC4899" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Movies */}
      {tab === 'movies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-5 p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Add Movie</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMovieMutation.mutate({
                  title: movieTitle,
                  synopsis: movieSynopsis,
                  release_date: new Date().toISOString().slice(0, 10),
                  duration_minutes: Number(movieDuration),
                  original_language: movieLanguage,
                  director: movieDirector,
                  genres: ['Drama'],
                });
              }}
              className="space-y-3"
            >
              <input
                required
                value={movieTitle}
                onChange={(e) => setMovieTitle(e.target.value)}
                placeholder="Movie Title"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
              <textarea
                required
                minLength={10}
                rows={3}
                value={movieSynopsis}
                onChange={(e) => setMovieSynopsis(e.target.value)}
                placeholder="Synopsis (min 10 chars)"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={movieLanguage}
                  onChange={(e) => setMovieLanguage(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={30}
                  max={300}
                  value={movieDuration}
                  onChange={(e) => setMovieDuration(e.target.value)}
                  placeholder="Minutes"
                  className="px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                />
              </div>
              <input
                required
                value={movieDirector}
                onChange={(e) => setMovieDirector(e.target.value)}
                placeholder="Director"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
              <Button type="submit" disabled={createMovieMutation.isPending} className="w-full">
                Create Movie
              </Button>
            </form>
          </Card>

          <div className="lg:col-span-7 space-y-2.5">
            {moviesData?.items?.map((m) => (
              <Card key={m.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#F8FAFC]">{m.title}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {m.original_language} • {m.duration_minutes} mins • {m.status}
                  </p>
                </div>
                <Badge variant="accent">{m.certification}</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Theatres & Managers */}
      {tab === 'theatres' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-6">
            <Card className="p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#F8FAFC]">Create Theatre</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createTheatreMutation.mutate({
                    name: theatreName,
                    city_name: theatreCity,
                    area: theatreArea,
                    address: theatreAddress,
                    facilities: ['Dolby Atmos', 'Parking'],
                  });
                }}
                className="space-y-3"
              >
                <input
                  required
                  value={theatreName}
                  onChange={(e) => setTheatreName(e.target.value)}
                  placeholder="Theatre Name"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                />
                <select
                  value={theatreCity}
                  onChange={(e) => setTheatreCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  required
                  value={theatreArea}
                  onChange={(e) => setTheatreArea(e.target.value)}
                  placeholder="Area"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                />
                <input
                  required
                  value={theatreAddress}
                  onChange={(e) => setTheatreAddress(e.target.value)}
                  placeholder="Full Address"
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                />
                <Button type="submit" className="w-full">
                  Create Theatre
                </Button>
              </form>
            </Card>

            <Card className="p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#F8FAFC]">Assign Theatre Manager</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  assignManagerMutation.mutate({ tId: assignTheatreId, uId: assignUserId });
                }}
                className="space-y-3"
              >
                <select
                  required
                  value={assignTheatreId}
                  onChange={(e) => setAssignTheatreId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  <option value="">Select Theatre...</option>
                  {theatres?.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.city_name})
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={assignUserId}
                  onChange={(e) => setAssignUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
                >
                  <option value="">Select User...</option>
                  {users?.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.email}) — {u.role}
                    </option>
                  ))}
                </select>
                <Button type="submit" variant="secondary" className="w-full">
                  Assign Manager
                </Button>
              </form>
            </Card>
          </div>

          <div className="lg:col-span-7 space-y-2.5">
            {theatres?.map((t) => (
              <Card key={t.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-bold text-[#F8FAFC]">{t.name}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {t.area}, {t.city_name}
                  </p>
                </div>
                <Badge variant="success">{t.available_shows_count} Shows</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Users */}
      {tab === 'users' && (
        <div className="space-y-2.5">
          {users?.map((u) => (
            <Card key={u.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-bold text-[#F8FAFC]">{u.full_name}</p>
                <p className="text-xs text-[#94A3B8]">{u.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={u.role}
                  onChange={(e) => roleMutation.mutate({ userId: u.id, role: e.target.value })}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B0D17] border border-[#30384A] text-xs text-[#F8FAFC]"
                >
                  <option value="customer">customer</option>
                  <option value="theatre_manager">theatre_manager</option>
                  <option value="admin">admin</option>
                </select>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => statusMutation.mutate({ userId: u.id, isActive: !u.is_active })}
                >
                  {u.is_active ? 'Active' : 'Inactive'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Bookings & Payments */}
      {tab === 'payments' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Recent Bookings</h2>
            {bookings?.map((b) => (
              <Card key={b.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-mono text-xs text-[#A78BFA]">{b.booking_code}</p>
                  <p className="text-sm font-bold text-[#F8FAFC]">{b.movie_title}</p>
                  <p className="text-xs text-[#94A3B8]">₹{b.total_amount.toFixed(2)}</p>
                </div>
                <Badge variant={b.status === 'confirmed' ? 'success' : 'accent'}>{b.status}</Badge>
              </Card>
            ))}
          </div>

          <div className="space-y-3">
            <h2 className="text-lg font-bold text-[#F8FAFC]">Simulated Payments</h2>
            {payments?.map((p) => (
              <Card key={p.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-mono text-xs text-[#A78BFA]">{p.payment_reference}</p>
                  <p className="text-xs text-[#94A3B8]">
                    {p.method} • ₹{p.amount.toFixed(2)} (Simulated)
                  </p>
                </div>
                <Badge variant={p.status === 'succeeded' ? 'success' : 'pink'}>{p.status}</Badge>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {tab === 'audit' && (
        <div className="space-y-2.5">
          {auditLogs?.map((log) => (
            <Card key={log.id} className="p-4 flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-[#F8FAFC]">{log.action}</p>
                <p className="text-xs text-[#94A3B8]">
                  Entity: {log.entity_type} #{log.entity_id ?? '-'} • {JSON.stringify(log.details)}
                </p>
              </div>
              <span className="text-xs text-[#94A3B8]">
                {new Date(log.created_at).toLocaleString()}
              </span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
