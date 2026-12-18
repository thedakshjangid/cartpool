import { useEffect, useState } from 'react';
import { api } from '../api';

// GET /me/savings, proposed on issue #8. A 404 means the server side is not live yet.
export function useSavings() {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let live = true;
    api.savings()
      .then((data) => live && setState({ data, error: null, loading: false }))
      .catch((error) => live && setState({ data: null, error, loading: false }));
    return () => { live = false; };
  }, []);
  return state;
}

