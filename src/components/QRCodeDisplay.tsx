import React, { useState, useEffect, useRef } from 'react';
import { generateQRToken } from '../lib/api';
import { RefreshCw } from 'lucide-react';
// @ts-ignore
import { QRCodeSVG } from 'qrcode.react';

interface QRCodeDisplayProps {
  subjectCode: string;
  sectionId: string;
}

const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ subjectCode, sectionId: _sectionId }) => {
  const [currentToken,  setCurrentToken]  = useState('');
  const [timeRemaining, setTimeRemaining] = useState(31);
  const [loading,       setLoading]       = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateNewToken = async () => {
    setLoading(true);
    try {
      const res = await generateQRToken(subjectCode);
      setCurrentToken(res.token);
      setTimeRemaining(31);
    } catch {
      // will retry on next interval
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    generateNewToken();
    intervalRef.current = setInterval(generateNewToken, 30000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectCode]);

  useEffect(() => {
    if (timeRemaining <= 0) return;
    const t = setTimeout(() => setTimeRemaining(p => Math.max(0, p - 1)), 1000);
    return () => clearTimeout(t);
  }, [timeRemaining]);

  const urgent = timeRemaining <= 7;
  const progress = timeRemaining / 31; // 0–1

  return (
    <div className="max-w-lg mx-auto">

      {/* QR card */}
      <div
        className="rounded-2xl border border-[#D4D4DC] p-8 shadow-xl mb-6"
        style={{ background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F7F9 100%)', boxShadow: '0 8px 40px rgba(26,26,31,0.10), inset 0 1px 0 rgba(255,255,255,0.9)' }}
      >
        <div className="flex flex-col items-center">

          {loading || !currentToken ? (
            <div
              className="w-72 h-72 flex items-center justify-center rounded-xl border border-[#D4D4DC]"
              style={{ background: 'linear-gradient(145deg, #F4F4F7, #E8E8EE)' }}
            >
              <div className="text-center">
                <RefreshCw className="h-10 w-10 text-[#9999A5] animate-spin mx-auto mb-3" />
                <p className="text-sm text-[#6B6B75]">Generating QR…</p>
              </div>
            </div>
          ) : (
            <>
              {/* QR frame with metallic border */}
              <div
                className="p-4 rounded-xl"
                style={{
                  background: 'linear-gradient(145deg, #FFFFFF, #F0F0F2)',
                  boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(26,26,31,0.08)',
                  border: '2px solid',
                  borderColor: urgent ? '#C0392B' : '#D4D4DC',
                  transition: 'border-color 0.3s',
                }}
              >
                <QRCodeSVG
                  value={currentToken}
                  size={256}
                  level="H"
                  includeMargin={false}
                />
              </div>

              {/* Token + countdown */}
              <div className="mt-6 w-full text-center">
                <p
                  className="text-xl font-black font-mono tracking-widest mb-3"
                  style={{ color: '#1A1A1F' }}
                >
                  {currentToken}
                </p>

                {/* Progress bar */}
                <div className="w-full h-1.5 rounded-full bg-[#E8E8EE] overflow-hidden mb-2">
                  <div
                    className="h-full rounded-full transition-all duration-1000"
                    style={{
                      width: `${progress * 100}%`,
                      background: urgent
                        ? 'linear-gradient(90deg, #C0392B, #E74C3C)'
                        : 'linear-gradient(90deg, #2C2C34, #6B6B75)',
                    }}
                  />
                </div>

                <div className="flex items-center justify-center gap-2">
                  <span
                    className="inline-block w-2 h-2 rounded-full"
                    style={{
                      background: urgent ? '#C0392B' : '#1A1A1F',
                      animation: urgent ? 'pulse 1s infinite' : 'none',
                    }}
                  />
                  <p
                    className="text-sm font-semibold"
                    style={{ color: urgent ? '#C0392B' : '#3D3D45' }}
                  >
                    Valid for {timeRemaining}s
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Instructions card */}
      <div
        className="rounded-xl border border-[#D4D4DC] px-6 py-4"
        style={{ background: 'linear-gradient(145deg, #FFFFFF 0%, #F7F7F9 100%)' }}
      >
        <p className="text-xs tracking-[0.2em] text-[#9999A5] uppercase mb-2">Instructions</p>
        <ul className="text-sm text-[#6B6B75] space-y-1">
          <li>· Students scan this QR with their mobile app</li>
          <li>· Code expires every <strong className="text-[#3D3D45]">31 seconds</strong> and auto-refreshes</li>
          <li>· Do not share the screen outside the classroom</li>
        </ul>
      </div>

    </div>
  );
};

export default QRCodeDisplay;
