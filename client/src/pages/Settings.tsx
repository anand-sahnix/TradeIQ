import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { authApi } from '@/lib/api';
import { useAuthStore } from '@/store';
import { User, Bell, Shield, CreditCard, Palette, Save, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const TABS = [
  { id: 'profile', label: 'Profile', Icon: User },
  { id: 'preferences', label: 'Preferences', Icon: Palette },
  { id: 'notifications', label: 'Notifications', Icon: Bell },
  { id: 'subscription', label: 'Subscription', Icon: CreditCard },
  { id: 'security', label: 'Security', Icon: Shield },
];

export const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const { user, updateUser } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: profileData } = useQuery({
    queryKey: ['profile'],
    queryFn: () => authApi.getProfile().then(r => r.data.data),
  });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    bio: '',
    tradingStyle: '',
    preferredMarket: '',
    timezone: 'Asia/Kolkata',
    currency: 'INR',
    startingCapital: '',
    riskPerTrade: '',
    maxDailyLoss: '',
  });

  React.useEffect(() => {
    if (profileData) {
      setProfileForm(f => ({
        ...f,
        name: profileData.name || f.name,
        bio: profileData.profile?.bio || '',
        tradingStyle: profileData.profile?.tradingStyle || '',
        preferredMarket: profileData.profile?.preferredMarket || '',
        timezone: profileData.profile?.timezone || 'Asia/Kolkata',
        currency: profileData.profile?.currency || 'INR',
        startingCapital: profileData.profile?.startingCapital || '',
        riskPerTrade: profileData.profile?.riskPerTrade || '',
        maxDailyLoss: profileData.profile?.maxDailyLoss || '',
      }));
    }
  }, [profileData]);

  const updateMutation = useMutation({
    mutationFn: (data: any) => authApi.updateProfile(data),
    onSuccess: (res) => {
      updateUser({ name: res.data.data.name });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('Profile updated!');
    },
    onError: () => toast.error('Failed to update profile'),
  });

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <div className="card p-6 space-y-4">
      <h3 className="font-semibold text-base" style={{ color: 'var(--text-primary)' }}>{title}</h3>
      {children}
    </div>
  );

  const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="form-group">{children && <label className="form-label">{label}</label>}{children}</div>
  );

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Settings</h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Manage your account and preferences</p>
      </div>

      <div className="flex gap-6">
        {/* Sidebar */}
        <div className="w-48 flex-shrink-0">
          <nav className="space-y-1">
            {TABS.map(({ id, label, Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left"
                style={{
                  background: activeTab === id ? 'var(--accent-dim)' : 'transparent',
                  color: activeTab === id ? 'var(--accent)' : 'var(--text-secondary)',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                }}
              >
                <Icon size={15} />
                {label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4">
          {activeTab === 'profile' && (
            <>
              {/* Avatar */}
              <div className="card p-6">
                <div className="flex items-center gap-4">
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center text-2xl font-bold"
                    style={{ background: 'var(--gradient-accent)', color: '#000' }}
                  >
                    {profileForm.name?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <h3 className="font-semibold" style={{ color: 'var(--text-primary)' }}>{profileForm.name}</h3>
                    <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>{user?.email}</p>
                    <span
                      className="badge badge-accent mt-1"
                      style={{ fontSize: 10 }}
                    >
                      {profileData?.subscription?.plan?.displayName || 'Free'} Plan
                    </span>
                  </div>
                </div>
              </div>

              <Section title="Personal Information">
                <div className="grid grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">Full Name</label>
                    <input className="form-input" value={profileForm.name}
                      onChange={e => setProfileForm({ ...profileForm, name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Trading Style</label>
                    <select className="form-input form-select" value={profileForm.tradingStyle}
                      onChange={e => setProfileForm({ ...profileForm, tradingStyle: e.target.value })}>
                      <option value="">Select style</option>
                      <option>Intraday</option>
                      <option>Swing</option>
                      <option>Positional</option>
                      <option>Scalping</option>
                      <option>Investor</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Bio</label>
                  <textarea className="form-input" rows={3} placeholder="Tell us about your trading journey..."
                    value={profileForm.bio} onChange={e => setProfileForm({ ...profileForm, bio: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">Preferred Market</label>
                    <select className="form-input form-select" value={profileForm.preferredMarket}
                      onChange={e => setProfileForm({ ...profileForm, preferredMarket: e.target.value })}>
                      <option value="">Select market</option>
                      {['STOCKS', 'OPTIONS', 'FUTURES', 'FOREX', 'CRYPTO', 'COMMODITIES', 'INDICES'].map(m => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Currency</label>
                    <select className="form-input form-select" value={profileForm.currency}
                      onChange={e => setProfileForm({ ...profileForm, currency: e.target.value })}>
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="EUR">EUR (€)</option>
                    </select>
                  </div>
                </div>
              </Section>

              <Section title="Trading Preferences">
                <div className="grid grid-cols-3 gap-4">
                  <div className="form-group">
                    <label className="form-label">Starting Capital (₹)</label>
                    <input type="number" className="form-input" placeholder="1000000"
                      value={profileForm.startingCapital}
                      onChange={e => setProfileForm({ ...profileForm, startingCapital: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Risk Per Trade (%)</label>
                    <input type="number" className="form-input" placeholder="1" step="0.1"
                      value={profileForm.riskPerTrade}
                      onChange={e => setProfileForm({ ...profileForm, riskPerTrade: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Max Daily Loss (₹)</label>
                    <input type="number" className="form-input" placeholder="5000"
                      value={profileForm.maxDailyLoss}
                      onChange={e => setProfileForm({ ...profileForm, maxDailyLoss: e.target.value })} />
                  </div>
                </div>
              </Section>

              <button
                onClick={() => updateMutation.mutate(profileForm)}
                disabled={updateMutation.isPending}
                className="btn btn-primary"
              >
                {updateMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </>
          )}

          {activeTab === 'subscription' && (
            <div className="space-y-4">
              <div
                className="card p-6 relative overflow-hidden"
                style={{ border: '1px solid rgba(0,212,170,0.3)', background: 'rgba(0,212,170,0.05)' }}
              >
                <div className="absolute right-4 top-4 opacity-10 text-6xl">⭐</div>
                <div className="badge badge-accent mb-3">Current Plan</div>
                <h3 className="text-2xl font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                  {profileData?.subscription?.plan?.displayName || 'Free'} Plan
                </h3>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  {profileData?.subscription?.status === 'ACTIVE' ? '✓ Active' : 'Inactive'}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { name: 'Free', price: '₹0', features: ['50 trades/month', 'Basic analytics', 'Journal'], color: 'var(--text-muted)' },
                  { name: 'Pro', price: '₹499/mo', features: ['Unlimited trades', 'Advanced analytics', 'AI Coach', 'PDF Reports'], color: 'var(--accent)', recommended: true },
                  { name: 'Premium', price: '₹999/mo', features: ['Everything in Pro', 'Priority support', 'Custom strategies', 'API access'], color: 'var(--warning)' },
                ].map(plan => (
                  <div
                    key={plan.name}
                    className="card p-5"
                    style={{ border: plan.recommended ? '1px solid rgba(0,212,170,0.4)' : undefined }}
                  >
                    {plan.recommended && (
                      <div className="badge badge-accent mb-3" style={{ fontSize: 10 }}>Most Popular</div>
                    )}
                    <h4 className="font-semibold mb-1" style={{ color: 'var(--text-primary)' }}>{plan.name}</h4>
                    <div className="text-xl font-bold mb-3 num" style={{ color: plan.color }}>{plan.price}</div>
                    <ul className="space-y-1.5 mb-4">
                      {plan.features.map(f => (
                        <li key={f} className="text-xs flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                          <span style={{ color: 'var(--profit)' }}>✓</span> {f}
                        </li>
                      ))}
                    </ul>
                    <button className={`btn w-full ${plan.recommended ? 'btn-primary' : 'btn-secondary'}`}
                      style={{ justifyContent: 'center', fontSize: 13 }}>
                      {plan.name === 'Free' ? 'Current Plan' : `Upgrade to ${plan.name}`}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <Section title="Change Password">
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input type="password" className="form-input" placeholder="••••••••" />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input type="password" className="form-input" placeholder="••••••••" />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input type="password" className="form-input" placeholder="••••••••" />
              </div>
              <button className="btn btn-primary"><Shield size={16} /> Update Password</button>
            </Section>
          )}

          {activeTab === 'notifications' && (
            <Section title="Notification Preferences">
              {[
                { label: 'Weekly Performance Report', desc: 'Get a summary every Sunday' },
                { label: 'Monthly P&L Report', desc: 'Monthly trading summary' },
                { label: 'Goal Achievements', desc: 'When you hit a trading goal' },
                { label: 'AI Coaching Insights', desc: 'New AI analysis available' },
              ].map(({ label, desc }) => (
                <div key={label} className="flex items-center justify-between py-2">
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{label}</p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</p>
                  </div>
                  <div className="relative w-10 h-5 cursor-pointer">
                    <input type="checkbox" className="sr-only" defaultChecked />
                    <div className="w-10 h-5 rounded-full" style={{ background: 'var(--accent)' }}>
                      <div className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black" />
                    </div>
                  </div>
                </div>
              ))}
            </Section>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
