import { useEffect, useState } from 'react';
import { musicApi } from './musicGraciouslyApi';

export default function useLearningReadiness(userId) {
  const [state, setState] = useState({ userId: null, features: {}, checked: false });
  useEffect(() => {
    if (!userId) return undefined;
    let active = true;
    async function check() {
      try {
        const { data } = await musicApi.get('/api/learning/readiness');
        if (active) setState({ userId, features: data.features || {}, checked: true });
      } catch {
        if (active) setState({ userId, features: {}, checked: true });
      }
    }
    check();
    const timer = setInterval(check, 120000);
    return () => { active = false; clearInterval(timer); };
  }, [userId]);
  return state.userId === userId ? state : { features: {}, checked: false };
}
