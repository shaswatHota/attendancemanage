import React, { useState, useEffect, useRef } from 'react';
import { generateQRToken } from '../lib/api';
import { RefreshCw } from 'lucide-react';
// @ts-ignore - qrcode.react types may not be available
import { QRCodeSVG } from 'qrcode.react';

interface QRCodeDisplayProps {
  subjectCode: string;
  facultyId: string;
  sectionId: string;
}

const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({ subjectCode, facultyId, sectionId }) => {
  const [currentToken, setCurrentToken] = useState<string>('');
  const [timeRemaining, setTimeRemaining] = useState<number>(31);
  const [loading, setLoading] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const generateNewToken = async () => {
    setLoading(true);
    try {
      const response = await generateQRToken(subjectCode, facultyId);
      setCurrentToken(response.token);
      setTimeRemaining(31);
    } catch (err) {
      console.error('Failed to generate QR token:', err);
      alert('Failed to generate QR code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Generate initial token
    generateNewToken();

    // Set up interval to refresh token every 30 seconds
    intervalRef.current = setInterval(() => {
      generateNewToken();
    }, 30000); // 30 seconds

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectCode, facultyId]);

  useEffect(() => {
    // Update countdown timer
    if (timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => Math.max(0, prev - 1));
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [timeRemaining]);

  return (
    <div className="w-full">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Attendance QR Code</h1>
          <p className="text-gray-600">Subject: {subjectCode}</p>
        </div>

        {/* QR Code Display */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex flex-col items-center justify-center">
            <div className="relative">
              {loading ? (
                <div className="w-96 h-96 flex items-center justify-center bg-gray-100 rounded-2xl">
                  <div className="text-center">
                    <RefreshCw className="h-12 w-12 text-gray-400 animate-spin mx-auto mb-4" />
                    <p className="text-gray-600">Generating QR Code...</p>
                  </div>
                </div>
              ) : currentToken ? (
                <>
                  <div className="bg-white p-6 rounded-2xl shadow-lg">
                    <QRCodeSVG 
                      value={currentToken} 
                      size={384}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <div className="mt-6 text-center">
                    <p className="text-2xl font-mono font-bold text-gray-900 mb-2">{currentToken}</p>
                    <div className="flex items-center justify-center space-x-2">
                      <div className={`h-3 w-3 rounded-full ${timeRemaining > 5 ? 'bg-green-500' : 'bg-orange-500 animate-pulse'}`}></div>
                      <p className={`text-lg font-semibold ${timeRemaining > 5 ? 'text-gray-700' : 'text-orange-600'}`}>
                        Valid for {timeRemaining} seconds
                      </p>
                    </div>
                  </div>
                </>
              ) : (
                <div className="w-96 h-96 flex items-center justify-center bg-gray-100 rounded-2xl">
                  <p className="text-gray-600">Loading QR Code...</p>
                </div>
              )}
            </div>

            <div className="mt-8 text-center">
              <p className="text-gray-600 mb-4">
                Students should scan this QR code with their mobile app
              </p>
              <p className="text-sm text-gray-500">
                QR code refreshes automatically every 30 seconds to prevent sharing
              </p>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h3 className="text-gray-900 font-semibold mb-2">Instructions:</h3>
          <ul className="text-gray-700 text-sm space-y-1">
            <li>• The QR code is valid for 31 seconds</li>
            <li>• It automatically refreshes every 30 seconds</li>
            <li>• Students must scan within the validity window</li>
            <li>• Use the "Home" tab to manually manage attendance if needed</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default QRCodeDisplay;

