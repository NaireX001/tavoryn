import { useEffect, useState } from 'react';

/* ---------- tiny router on clean paths: app.tavoryn.org/contacts/123 ---------- */
const read = () => [location.pathname === '/' ? '/dashboard' : location.pathname, location.search.slice(1)];
export function useRoute() {
  const [r, setR] = useState(read);
  useEffect(() => { const f = () => { const n = read(); setR(o => { if (o[0] !== n[0]) window.scrollTo(0, 0); return n; }); }; addEventListener('popstate', f); return () => removeEventListener('popstate', f); }, []);
  return { path: r[0], query: new URLSearchParams(r[1] || '') };
}
export const go = (to: string) => { if (to.startsWith('#')) to = to.slice(1); if (location.pathname + location.search === to) return; history.pushState(null, '', to); dispatchEvent(new PopStateEvent('popstate')); };

/* plain <a href="/x"> links inside the app move without a page reload */
document.addEventListener('click', e => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const a = (e.target as Element)?.closest?.('a'); if (!a) return;
  const href = a.getAttribute('href'); if (!href || !href.startsWith('/') || href.startsWith('//') || a.target === '_blank' || a.hasAttribute('download')) return;
  e.preventDefault(); go(href);
});
