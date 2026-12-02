import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { User, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { CITIES } from '../../context/CityContext';
import { LANGUAGES } from '../../data/demoShowcase';
import { Button, Card, Badge } from '../../components/common/UI';

export function ProfilePage() {
  const { user, updateProfile, changePassword } = useAuth();
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    formState: { isSubmitting: savingProfile },
  } = useForm({
    defaultValues: {
      full_name: user?.full_name || '',
      phone: user?.profile?.phone || '',
      preferred_city: user?.profile?.preferred_city || 'Chennai',
      preferred_language: user?.profile?.preferred_language || 'English',
    },
  });

  const {
    register: registerPwd,
    handleSubmit: handlePwdSubmit,
    reset: resetPwd,
    formState: { isSubmitting: savingPwd },
  } = useForm();

  const onSaveProfile = async (values) => {
    setProfileMsg({ type: '', text: '' });
    try {
      await updateProfile(values);
      setProfileMsg({ type: 'success', text: 'Profile preferences saved.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to update profile.',
      });
    }
  };

  const onChangePassword = async (values) => {
    setPwdMsg({ type: '', text: '' });
    try {
      await changePassword(values);
      resetPwd();
      setPwdMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setPwdMsg({
        type: 'error',
        text: err.response?.data?.detail || 'Failed to change password.',
      });
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFC]">Account & Preferences</h1>
          <p className="text-sm text-[#94A3B8] mt-1">{user?.email}</p>
        </div>
        <Badge variant="accent" className="uppercase tracking-wider">
          Role: {user?.role}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Form */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <User className="h-5 w-5 text-[#8B5CF6]" />
            <h2 className="text-lg font-bold text-[#F8FAFC]">Profile Details</h2>
          </div>

          {profileMsg.text && (
            <div
              className={`flex items-center gap-2 p-3 rounded-xl text-xs ${
                profileMsg.type === 'success'
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : 'bg-[#EC4899]/15 text-[#F472B6]'
              }`}
            >
              {profileMsg.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              {profileMsg.text}
            </div>
          )}

          <form onSubmit={handleProfileSubmit(onSaveProfile)} className="space-y-3.5">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Full Name</label>
              <input
                type="text"
                {...registerProfile('full_name', { required: true })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Phone</label>
              <input
                type="text"
                {...registerProfile('phone')}
                placeholder="+91 98765 43210"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Preferred City</label>
              <select
                {...registerProfile('preferred_city')}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Preferred Language</label>
              <select
                {...registerProfile('preferred_language')}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              >
                {LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>

            <Button type="submit" disabled={savingProfile} className="w-full">
              {savingProfile ? 'Saving...' : 'Save Preferences'}
            </Button>
          </form>
        </Card>

        {/* Password Form */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-[#EC4899]" />
            <h2 className="text-lg font-bold text-[#F8FAFC]">Security</h2>
          </div>

          {pwdMsg.text && (
            <div
              className={`flex items-center gap-2 p-3 rounded-xl text-xs ${
                pwdMsg.type === 'success'
                  ? 'bg-[#10B981]/15 text-[#10B981]'
                  : 'bg-[#EC4899]/15 text-[#F472B6]'
              }`}
            >
              {pwdMsg.type === 'success' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              {pwdMsg.text}
            </div>
          )}

          <form onSubmit={handlePwdSubmit(onChangePassword)} className="space-y-3.5">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Current Password</label>
              <input
                type="password"
                {...registerPwd('current_password', { required: true })}
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
            </div>

            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">New Password</label>
              <input
                type="password"
                {...registerPwd('new_password', { required: true, minLength: 8 })}
                placeholder="Minimum 8 characters"
                className="w-full px-3 py-2 rounded-xl bg-[#0B0D17] border border-[#30384A] text-sm text-[#F8FAFC]"
              />
            </div>

            <Button type="submit" variant="secondary" disabled={savingPwd} className="w-full">
              {savingPwd ? 'Updating...' : 'Update Password'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
