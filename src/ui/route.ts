import { useEffect, useState } from 'react';

/* ---------- tiny hash router ---------- */
export function useRoute() {
  const read = () => (location.hash.replace(/^#/, '') || '/dashboard').split('?');
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => { const n = read(); setR(o => { if (o[0] !== n[0]) window.scrollTo(0, 0); return n; }); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return { path: r[0], query: new URLSearchParams(r[1] || '') };
}
export const go = (to: string) => { location.hash = to; };
