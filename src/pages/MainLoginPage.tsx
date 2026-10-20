import React from 'react';
import LoginPage from './LoginPage';

/**
 * Entry point for the unauthenticated flow.
 * LoginPage now manages both the identity step and the OTP step internally,
 * so MainLoginPage is a thin wrapper kept for backwards-compat with App routing.
 */
const MainLoginPage: React.FC = () => <LoginPage />;

export default MainLoginPage;
