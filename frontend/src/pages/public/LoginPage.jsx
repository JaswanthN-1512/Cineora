import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Clapperboard, LogIn, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Card } from '../../components/common/UI';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const DEMO_ACCOUNTS = [
  { label: 'Customer Demo', email: 'customer@cineora.demo', password: 'DemoUser@123' },
  { label: 'Manager Demo', email: 'manager@cineora.demo', password: 'DemoManager@123' },
  { label: 'Admin Demo', email: 'admin@cineora.demo', password: 'DemoAdmin@123' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const redirectTo = location.state?.from || '/';

  const onSubmit = async (values) => {
    setServerError('');
    try {
      const user = await login(values);
      if (user.role === 'admin') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'theatre_manager') {
        navigate('/manager', { replace: true });
      } else {
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Unable to sign in. Please check your credentials.');
    }
  };

  const fillDemo = (account) => {
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto h-11 w-11 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#EC4899] flex items-center justify-center">
            <Clapperboard className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Welcome back to Cineora</h1>
          <p className="text-sm text-[#94A3B8]">Sign in to book seats, preview SeatVision, and manage tickets.</p>
        </div>

        {serverError && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EC4899]/10 border border-[#EC4899]/40 text-sm text-[#F472B6]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
            {errors.email && <p className="text-xs text-[#EC4899] mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
            {errors.password && <p className="text-xs text-[#EC4899] mt-1">{errors.password.message}</p>}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            <LogIn className="h-4 w-4" />
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </Button>
        </form>

        {/* Demo Account Quick Fill */}
        <div className="pt-4 border-t border-[#30384A] space-y-2.5">
          <p className="text-[11px] font-medium text-[#94A3B8] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#8B5CF6]" />
            Non-sensitive demo accounts (for local testing):
          </p>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => fillDemo(acc)}
                className="px-2 py-1.5 rounded-lg bg-[#1C2231] border border-[#30384A] hover:border-[#8B5CF6] text-[11px] text-[#F8FAFC] transition-colors cursor-pointer"
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-[#94A3B8]">
          New to Cineora?{' '}
          <Link to="/register" className="text-[#A78BFA] hover:text-[#EC4899] font-medium">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
