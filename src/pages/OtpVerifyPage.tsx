import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAttendanceStore } from '../store/attendanceStore';
import { requestOTP, verifyOTP } from '../lib/api';

interface OtpVerifyPageProps {
  facultyId: string;
  facultyName: string;
  mobileHint?: string;
  onBack: () => void;
}

const OtpVerifyPage: React.FC<OtpVerifyPageProps> = ({
  facultyId,
  facultyName,
  mobileHint: initialHint,
  onBack,
}) => {
  const [otp,           setOtp]          = useState('');
  const [mobileHint,    setMobileHint]   = useState(initialHint ?? '');
  const [error,         setError]        = useState('');
  const [loading,       setLoading]      = useState(false);
  const [resendCooldown,setResendCooldown] = useState(0);

  const inputRef  = useRef<HTMLInputElement>(null);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasSentRef = useRef(false);

  const navigate = useNavigate();
  const completeOtpLogin = useAttendanceStore(s => s.completeOtpLogin);

  useEffect(() => {
    if (hasSentRef.current) return;
    hasSentRef.current = true;
    sendOtp();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function sendOtp() {
    setLoading(true);
    setError('');
    try {
      const res = await requestOTP(facultyId);
      setMobileHint(res.mobileHint);
      startCooldown(30);
      inputRef.current?.focus();
    } catch (err: any) {
      setError(err.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  }

  function startCooldown(s: number) {
    setResendCooldown(s);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(timerRef.current!); return 0; }
        return prev - 1;
      });
    }, 1000);
  }

  const handleOtpChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) return;
    setError('');
    setLoading(true);
    try {
      const res = await verifyOTP(facultyId, otp);
      completeOtpLogin(res.token, res.faculty);
      navigate('/select-class');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP. Please try again.');
      setOtp('');
      inputRef.current?.focus();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: 'linear-gradient(160deg, #E8E8EE 0%, #F4F4F7 50%, #DCDCE4 100%)' }}
    >
      <div className="w-full max-w-md">

        {/* Back */}
        <button
          onClick={onBack}
          className="mb-8 text-xs tracking-[0.25em] text-[#9999A5] uppercase hover:text-[#3D3D45] transition-colors focus:outline-none focus-visible:underline"
        >
          ← Back
        </button>

        {/* Wordmark */}
        <div className="mb-10">
          <p className="text-xs tracking-[0.35em] text-[#9999A5] uppercase mb-1">SmartAttend</p>
          <h1 className="text-4xl font-black text-[#1A1A1F] leading-tight">Verify identity</h1>
          <p className="mt-2 text-sm text-[#6B6B75]">
            Hi, <span className="font-semibold text-[#3D3D45]">{facultyName}</span>.{' '}
            {mobileHint
              ? <>OTP sent to <span className="font-mono text-[#3D3D45]">{mobileHint}</span>.</>
              : 'Sending OTP…'}
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border border-[#D4D4DC] p-8 shadow-lg"
          style={{ background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F7F9 100%)' }}
        >
          <form onSubmit={handleSubmit} noValidate>

            <label htmlFor="otp-input" className="block text-xs tracking-[0.2em] text-[#6B6B75] uppercase mb-3">
              6-digit code
            </label>

            {/* OTP input — large mono digits */}
            <input
              id="otp-input"
              ref={inputRef}
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              value={otp}
              onChange={handleOtpChange}
              maxLength={6}
              placeholder="000000"
              className="w-full bg-white border border-[#D4D4DC] rounded-lg px-4 py-4 text-[#1A1A1F] text-4xl font-black font-mono tracking-[0.5em] text-center placeholder:text-[#DCDCE4] focus:outline-none focus:border-[#1A1A1F] transition-colors mb-6"
              aria-describedby={error ? 'otp-error' : undefined}
            />

            {error && (
              <p id="otp-error" role="alert" className="text-sm text-[#C0392B] bg-red-50 border border-red-200 rounded-lg px-4 py-2 mb-4">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-3.5 rounded-lg text-white font-bold text-sm tracking-widest uppercase transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A1A1F] focus-visible:ring-offset-2 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #2C2C34 0%, #1A1A1F 60%, #111118 100%)' }}
            >
              {loading ? 'Verifying…' : 'Confirm'}
            </button>

          </form>
        </div>

        {/* Resend */}
        <div className="mt-6 text-center">
          {resendCooldown > 0 ? (
            <p className="text-xs text-[#9999A5]">
              Resend in <span className="font-mono text-[#6B6B75]">{resendCooldown}s</span>
            </p>
          ) : (
            <button
              onClick={sendOtp}
              disabled={loading}
              className="text-xs text-[#6B6B75] hover:text-[#1A1A1F] transition-colors focus:outline-none focus-visible:underline disabled:opacity-40"
            >
              Resend OTP
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default OtpVerifyPage;
