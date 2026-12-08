import { getState } from '../lib/store.js';
export function renderNavigation(route) {
  document.getElementById('back-button').disabled = route === '/' || route === '/money';
  const active = route === '/help' ? null : route === '/' || route === '/money' ? 'Money' : route.startsWith('/compare') ? 'Compare' : route.startsWith('/plan') ? 'Decide' : route.startsWith('/saved') ? 'Saved' : 'Explore';
  const count = getState().selected.length;
  const savedCount = getState().saved.length;
  document.getElementById('navigation').innerHTML = [['Money', '/money'], ['Explore', '/explore'], ['Compare', '/compare'], ['Decide', '/plan'], ['Saved', '/saved']].map(([label, href]) => `<a href="#${href}" ${label === active ? 'aria-current="page"' : ''}><span>${label}</span>${label === 'Compare' && count ? `<span class="nav-count" aria-label="${count} selected">${count}</span>` : ''}${label === 'Saved' && savedCount ? `<span class="nav-count" aria-label="${savedCount} saved">${savedCount}</span>` : ''}</a>`).join('');
}
