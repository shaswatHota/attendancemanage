import React, { useState } from 'react';
import LoginPage from './LoginPage';
import SubjectCodeLoginPage from './SubjectCodeLoginPage';

const MainLoginPage: React.FC = () => {
  const [step, setStep] = useState<'verify' | 'subject-otp'>('verify');

  const handleFacultyVerified = () => {
    setStep('subject-otp');
  };

  if (step === 'subject-otp') {
    return <SubjectCodeLoginPage />;
  }

  return <LoginPage onVerified={handleFacultyVerified} />;
};

export default MainLoginPage;

