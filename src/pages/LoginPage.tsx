import React, { useState } from 'react';
import { verifyFaculty } from '../lib/api';
import OtpVerifyPage from './OtpVerifyPage';

const LoginPage: React.FC = () => {
  const [name,  setName]  = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [step, setStep] = useState<'identity' | 'otp'>('identity');
  const [verifiedFacultyId,   setVerifiedFacultyId]   = useState('');
  const [verifiedFacultyName, setVerifiedFacultyName] = useState('');
  const [mobileHint,          setMobileHint]          = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await verifyFaculty(name.trim(), phone.trim());
      sessionStorage.setItem('verifiedFaculty', JSON.stringify(res.faculty));
      setVerifiedFacultyId(res.faculty.id);
      setVerifiedFacultyName(res.faculty.name);
      setMobileHint(res.faculty.mobileNumber.replace(/\d(?=\d{2})/g, '*'));
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Verification failed. Check your name and phone number.');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'otp') {
    return (
      <OtpVerifyPage
        facultyId={verifiedFacultyId}
        facultyName={verifiedFacultyName}
        mobileHint={mobileHint}
        onBack={() => { setStep('identity'); setError(''); }}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: 'linear-gradient(160deg, #E8E8EE 0%, #F4F4F7 50%, #DCDCE4 100%)' }}
    >
      <div className="w-full max-w-md">

        {/* Wordmark */}
        <div className="mb-10">
          <p className="text-xs tracking-[0.35em] text-[#9999A5] uppercase mb-1">SmartAttend</p>
          <h1
            className="text-4xl font-black leading-tight"
            style={{ color: '#1A1A1F' }}
          >
            Faculty login
          </h1>
          <p className="mt-2 text-sm text-[#6B6B75]">
            Enter your registered name and phone number.
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border border-[#D4D4DC] p-8 shadow-lg"
          style={{ background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F7F9 100%)' }}
        >
          <form onSubmit={handleSubmit} noValidate className="space-y-7">

            {/* Name */}
            <div>
              <label htmlFor="name" className="block text-xs tracking-[0.2em] text-[#6B6B75] uppercase mb-2">
                Full name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Dr. John Doe"
                required
                autoFocus
                className="w-full bg-white border border-[#D4D4DC] rounded-lg px-4 py-3 text-[#1A1A1F] text-base placeholder:text-[#C0C0CA] focus:outline-none focus:border-[#1A1A1F] transition-colors"
              />
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-xs tracking-[0.2em] text-[#6B6B75] uppercase mb-2">
                Phone number
              </label>
              <input
                id="phone"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="registered mobile"
                required
                className="w-full bg-white border border-[#D4D4DC] rounded-lg px-4 py-3 text-[#1A1A1F] text-base font-mono placeholder:text-[#C0C0CA] focus:outline-none focus:border-[#1A1A1F] transition-colors"
              />
              <p className="text-xs text-[#9999A5] mt-1.5">Enter the number registered with the system.</p>
            </div>

            {/* Error */}
            {error && (
              <p role="alert" className="text-sm text-[#C0392B] bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                {error}
              </p>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading || !name.trim() || !phone.trim()}
              className="w-full py-3.5 rounded-lg text-white font-bold text-sm tracking-widest uppercase transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1F] focus-visible:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #2C2C34 0%, #1A1A1F 60%, #111118 100%)' }}
            >
              {loading ? 'Checking…' : 'Continue →'}
            </button>

          </form>
        </div>

        {/* Footer hint */}
        <p className="text-center text-xs text-[#9999A5] mt-6">
          Contact your administrator if you're not registered.
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
