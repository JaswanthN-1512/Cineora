import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CITIES } from '../../context/CityContext';
import { Button, Card } from '../../components/common/UI';

const registerSchema = z
  .object({
    full_name: z.string().min(2, 'Full name must be at least 2 characters'),
    email: z.string().email('Enter a valid email address'),
    preferred_city: z.string().min(2),
    password: z.string().min(8, 'Password must be at least 8 characters'),
    confirmPassword: z.string().min(8, 'Confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export function RegisterPage() {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { preferred_city: 'Chennai' },
  });

  const onSubmit = async ({ full_name, email, preferred_city, password }) => {
    setServerError('');
    try {
      await registerUser({ full_name, email, preferred_city, password });
      navigate('/', { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.detail || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Create your Cineora account</h1>
          <p className="text-sm text-[#94A3B8]">Your Movie. Your Seat. Your View.</p>
        </div>

        {serverError && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[#EC4899]/10 border border-[#EC4899]/40 text-sm text-[#F472B6]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              {...register('full_name')}
              placeholder="Aarav Menon"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
            {errors.full_name && <p className="text-xs text-[#EC4899] mt-1">{errors.full_name.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              {...register('email')}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
            {errors.email && <p className="text-xs text-[#EC4899] mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-city" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Preferred City
            </label>
            <select
              id="reg-city"
              {...register('preferred_city')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            >
              {CITIES.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Password
            </label>
            <input
              id="reg-pass"
              type="password"
              {...register('password')}
              placeholder="Minimum 8 characters"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
            {errors.password && <p className="text-xs text-[#EC4899] mt-1">{errors.password.message}</p>}
          </div>

          <div>
            <label htmlFor="reg-confirm" className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Confirm Password
            </label>
            <input
              id="reg-confirm"
              type="password"
              {...register('confirmPassword')}
              placeholder="Re-enter password"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#8B5CF6]"
            />
            {errors.confirmPassword && (
              <p className="text-xs text-[#EC4899] mt-1">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            <UserPlus className="h-4 w-4" />
            {isSubmitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-sm text-[#94A3B8]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#A78BFA] hover:text-[#EC4899] font-medium">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
