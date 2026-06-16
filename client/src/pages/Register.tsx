import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store';
import { TrendingUp, Eye, EyeOff, Loader2, CheckCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z
    .string()
    .min(8, 'At least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Must have uppercase, lowercase and number'),
});

type RegisterForm = z.infer<typeof registerSchema>;

const features = [
  'Unlimited trade journaling',
  'Advanced performance analytics',
  'AI-powered coaching insights',
  'Psychology & emotion tracking',
];

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const setAuth = useAuthStore(s => s.setAuth);
  const [showPassword, setShowPassword] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const registerMutation = useMutation({
    mutationFn: (data: RegisterForm) => authApi.register(data).then(r => r.data),
    onSuccess: (data) => {
      setAuth(data.data.user, data.data.accessToken, data.data.refreshToken);
      toast.success('Account created! Welcome to TradeIQ 🎉');
      navigate('/dashboard');
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.message || 'Registration failed');
    },
  });

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--bg-base)' }}
    >
      <div className="hero-glow hero-glow-accent" style={{ top: '-200px', right: '-100px', position: 'fixed' }} />

      <div className="w-full max-w-4xl animate-fade-in grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
        {/* Left: Features */}
        <div className="hidden md:block">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
            style={{ background: 'var(--gradient-accent)' }}
          >
            <TrendingUp size={22} color="#000" strokeWidth={2.5} />
          </div>
          <h1 className="text-3xl font-bold mb-2">
            <span className="gradient-text">TradeIQ</span>
          </h1>
          <p className="text-lg mb-6" style={{ color: 'var(--text-secondary)' }}>
            The smartest way to journal your trades and become a consistently profitable trader.
          </p>
          <div className="space-y-3">
            {features.map((f) => (
              <div key={f} className="flex items-center gap-3">
                <CheckCircle size={18} style={{ color: 'var(--profit)', flexShrink: 0 }} />
                <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{f}</span>
              </div>
            ))}
          </div>
          <div
            className="mt-8 rounded-xl p-4"
            style={{ background: 'var(--bg-card)', border: '1px solid var(--border)' }}
          >
            <p className="text-sm italic mb-2" style={{ color: 'var(--text-secondary)' }}>
              "TradeIQ helped me identify that I was losing 80% of my trades on Mondays. That one insight saved me thousands."
            </p>
            <p className="text-xs font-medium" style={{ color: 'var(--accent)' }}>— Rahul K., Options Trader</p>
          </div>
        </div>

        {/* Right: Form */}
        <div className="card-elevated p-8">
          <div className="flex items-center gap-2 mb-1 md:hidden">
            <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: 'var(--gradient-accent)' }}>
              <TrendingUp size={16} color="#000" strokeWidth={2.5} />
            </div>
            <span className="font-bold gradient-text">TradeIQ</span>
          </div>
          <h2 className="text-xl font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>
            Create your account
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
            Free forever. No credit card required.
          </p>

          <form onSubmit={handleSubmit(d => registerMutation.mutate(d))} className="space-y-4">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input {...register('name')} className="form-input" placeholder="Anand Kumar" />
              {errors.name && <p className="form-error">{errors.name.message}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input {...register('email')} type="email" className="form-input" placeholder="you@example.com" />
              {errors.email && <p className="form-error">{errors.email.message}</p>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Minimum 8 characters"
                  style={{ paddingRight: 44 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2"
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && <p className="form-error">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full"
              disabled={registerMutation.isPending}
              style={{ justifyContent: 'center' }}
            >
              {registerMutation.isPending && <Loader2 size={16} className="animate-spin" />}
              {registerMutation.isPending ? 'Creating account...' : 'Create Free Account'}
            </button>
          </form>

          <p className="mt-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            By signing up, you agree to our Terms of Service and Privacy Policy
          </p>

          <div className="mt-4 text-center">
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Already have an account?{' '}
              <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 500 }}>
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
