import { useEffect, useState } from 'react';

export const ROUTES = [
  { id: 'overview', label: 'Overview' },
  { id: 'move', label: 'Move money' },
  { id: 'activity', label: 'Activity' },
  { id: 'insights', label: 'Insights' },
];

function readRoute() {
  const id = window.location.hash.replace(/^#\/?/, '').split('?')[0];
  return ROUTES.some((r) => r.id === id) ? id : 'overview';
}

// Hash routing (#/activity) keeps every page on the same file, so refreshing a
// page on GitHub Pages never asks the server for a path that does not exist.
export function useHashRoute() {
  const [route, setRoute] = useState(readRoute);
  useEffect(() => {
    const onChange = () => setRoute(readRoute());
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
