import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import {
  clearAuthState,
  defaultAuthenticatedPath,
  fetchCurrentUser,
  readAuthState,
  writeAuthState,
} from './authClient';

export default function useAuthenticatedUser(requiredRole = null) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => setAttempt((current) => current + 1), []);

  useEffect(() => {
    if (!router.isReady) return undefined;
    let active = true;
    const saved = readAuthState();

    if (!saved?.accessToken) {
      setLoading(false);
      const next = encodeURIComponent(router.asPath || '/account');
      router.replace(`/login?next=${next}`);
      return undefined;
    }

    // Hydrate from the locally persisted session first. This keeps the shell
    // and dashboard visible while the API validates the token in the background.
    const cachedProfile = saved.user;
    if (cachedProfile?.role && (!requiredRole || cachedProfile.role === requiredRole)) {
      setUser(cachedProfile);
      setLoading(false);
      setError('');
    } else {
      setLoading(true);
    }

    async function verifySession() {
      try {
        const response = await fetchCurrentUser(saved.accessToken);
        const profile = response.user || response;
        if (!profile.role) throw new Error('Your account role is missing. Please contact support.');
        if (requiredRole && profile.role !== requiredRole) {
          router.replace(defaultAuthenticatedPath(profile.role));
          return;
        }
        writeAuthState({ ...saved, user: profile });
        if (active) {
          setUser(profile);
          setError('');
        }
      } catch (authError) {
        if (authError.status === 401) {
          clearAuthState();
          router.replace(`/login?next=${encodeURIComponent(router.asPath || '/account')}`);
          return;
        }
        // A cached, previously authenticated profile remains usable during a
        // temporary API outage; only a cold session needs an error state.
        if (active && !cachedProfile) setError(authError.message || 'Unable to verify your account.');
      } finally {
        if (active) setLoading(false);
      }
    }

    verifySession();
    return () => { active = false; };
  }, [attempt, requiredRole, router, router.asPath, router.isReady]);

  return { user, loading, error, retry };
}
