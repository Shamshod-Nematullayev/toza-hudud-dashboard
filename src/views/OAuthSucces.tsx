import { useEffect, useState } from 'react';
import axios from 'axios';
import Cookies from 'js-cookie';
import { SERVER_URL } from 'store/constant';

export default function OAuthSuccess() {
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const exchangeSession = async () => {
      try {
        const { data } = await axios.post(
          `${SERVER_URL}/auth/refresh-token`,
          {},
          { withCredentials: true }
        );
        if (!active) return;

        if (!data?.accessToken) {
          setStatus('error');
          return;
        }

        Cookies.set('accessToken', data.accessToken);
        setStatus('success');

        timer = setTimeout(() => {
          window.location.href = '/';
        }, 1500);
      } catch {
        if (!active) return;
        setStatus('error');
      }
    };

    exchangeSession();

    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return (
    <div style={containerStyle}>
      {status === 'loading' && <p>Authenticating...</p>}
      {status === 'success' && <p>Login successful. Redirecting...</p>}
      {status === 'error' && (
        <>
          <p>Authentication failed.</p>
          <a href="/login">Back to Login</a>
        </>
      )}
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  height: '100vh',
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  flexDirection: 'column',
  fontFamily: 'sans-serif',
  fontSize: '18px'
};
