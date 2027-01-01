import { useEffect, useState } from 'react';
import { readAuthState } from './authClient';

export default function useStoredUser() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const syncUser = () => setUser(readAuthState()?.user || null);
    syncUser();
    window.addEventListener('storage', syncUser);
    window.addEventListener('music-graciously-auth-change', syncUser);
    return () => {
      window.removeEventListener('storage', syncUser);
      window.removeEventListener('music-graciously-auth-change', syncUser);
    };
  }, []);

  return user;
}
