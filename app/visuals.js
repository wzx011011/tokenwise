import { brands } from './brands.js?v=e22aad21b929';

const paths = {
  plans: 'M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 9h18M9 9v12',
  model: 'M3 3v16a2 2 0 0 0 2 2h16M8 15v-4m5 4V5m5 10V8',
  book: 'M12 6v14c-2-2-6-2-10-1V5c4-1 8-1 10 1 2-2 6-2 10-1v14c-4-1-8-1-10 1',
  moon: 'M20.9 13.4a9 9 0 1 1-10.4-10.3 7.4 7.4 0 0 0 10.4 10.3Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19m0-14-1.5 1.5m-11 11L5 19',
  filter: 'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  search: 'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5 5',
  reset: 'M3.5 10a8.5 8.5 0 1 1 1 6M3 4v6h6',
  sort: 'M7 20V4L3 8m4-4 4 4m6-4v16l-4-4m4 4 4-4',
  grid: 'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z',
  list: 'M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13',
  calendar: 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4m8-4v4M3 10h18m-12 5 2 2 4-4',
  building: 'M3 21h18M5 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17m0-12h4a1 1 0 0 1 1 1v11M8 7h1m2 0h1m-4 4h1m2 0h1m-4 4h1m2 0h1',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  down: 'm6 9 6 6 6-6',
  plus: 'M5 12h14M12 5v14',
  check: 'm4 12 5 5L20 6',
  close: 'M6 6l12 12M6 18 18 6',
  compare: 'M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4zM15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4z',
  external: 'M14 4h6v6m0-6L10 14m-1-9H5a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-4',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5M12 8v.1',
  chart: 'm3 17 6-7 4 4 8-9m-6 0h6v6',
  link: 'm10 13 4-4m-6 2-2 2a4 4 0 0 0 6 6l3-3m-6-8 3-3a4.3 4.3 0 0 1 6 6l-2 2',
};

export function icon(id, size = 18) {
  return `<svg width="${size}" height="${size}" class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
}

export const vendorIcon = vendor => `<span aria-hidden="true" class="vendor-mark">${brands[vendor] ?? icon('layers')}</span>`;

// Decorative isometric stacks. Dimensions are independent of plan prices and model scores.
export function illustration() {
  const gradients = {
    sea: ['#0b8779','#04ad8f','#55e1b2','#0ba78c','#007567'],
    frost: ['#b4e9dc','#e7fbf4','#fff','#dcf7ee','#94dccd'],
    edge: ['#0c917b','#60e1af','#98f3c4'],
    glass: ['#95e1c9','#dffcf1','#f6fffd'],
  };
  const defs = Object.entries(gradients).map(([key, stops]) =>
    `<linearGradient id="${key}" ${stops.length === 3 ? 'x1="10%" y1="100%" x2="60%" y2="0%"' : ''}>${
      stops.map((color, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${color}"/>`).join('')
    }</linearGradient>`).join('');
  const tile = (y, green) => `<g transform="translate(0 ${y})">
    <path d="M-71 0h142v11q0 5-8 9L12 46q-12 6-24 0l-51-26q-8-4-8-9z" fill="url(#${green ? 'sea' : 'frost'})" stroke="${green ? '#138e77' : '#82d2bb'}" stroke-width=".7"/>
    <path d="M-63 -8-12-34q12-6 24 0l51 26q16 8 0 16L12 34q-12 6-24 0L-63 8Q-79 0-63-8Z" fill="url(#${green ? 'edge' : 'glass'})" stroke="#f4fffb" stroke-width="1.4"/>
    <path d="M-68 15  -10 44q10 5 20 0l58-29" fill="none" stroke="#fff" stroke-opacity=".5"/>
  </g>`;
  const stack = (x,y,scale,count) => `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cy="${count * 18 + 11}" rx="69" ry="32" filter="url(#shadow)" fill="#116e60" opacity=".28"/>
    ${Array.from({length:count}, (_,i)=>tile(18 * (count-i-1), i===count-1 || i===0)).join('')}
    <path transform="matrix(1 .51 -1 .51 0 0)" d="M-20-14h40l-4 9H6v23H-6V-5h-14Z" fill="#fff" fill-opacity=".96"/>
  </g>`;
  return `<svg viewBox="0 0 570 194" aria-hidden="true">
    <defs>${defs}<filter id="shadow" x="-50%" y="-100%" width="200%" height="300%"><feGaussianBlur stdDeviation="9"/></filter>
      <pattern id="mesh" width="74" height="38" patternUnits="userSpaceOnUse">
        <path d="M0 19 37 0 74 19 37 38Z" fill="none" stroke="currentColor" stroke-width=".65" opacity=".22"/>
        <circle cx="37" r="1.25" fill="currentColor" opacity=".5"/>
      </pattern>
      <linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".33" stop-color="white"/><stop offset=".8" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
      <mask id="crop"><rect width="570" height="194" fill="url(#fade)"/></mask>
    </defs>
    <g mask="url(#crop)"><rect width="570" height="194" fill="url(#mesh)"/>
      <path d="m0 95 148-76 148 76 74-38 111 57 89-46M0 152l111-57 148 76 148-76 163 84" fill="none" stroke="currentColor" stroke-width="1.1" stroke-dasharray="4 4"/>
      <g fill="currentColor">${[[111,95],[148,19],[259,171],[481,114],[370,57],[74,114],[407,95]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3"/>`).join('')}</g></g>
    ${stack(188,100,.62,2)}${stack(411,95,.76,3)}${stack(296,60,1.06,5)}
    <path d="M201 32v14m-7-7h14m231 98v12m-6-6h12m-91-120v9m-4.5-4.5h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
}

export function initTheme(button) {
  const key = 'tokenwise.appearance';
  let dark = false;
  try { dark = localStorage.getItem(key) === 'dark'; } catch { /* Private browsing. */ }
  const apply = () => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]').content = dark ? '#101c1b' : '#f5f8f7';
    button.innerHTML = icon(dark ? 'sun' : 'moon', 20);
    button.title = dark ? '切换浅色模式' : '切换深色模式';
    button.setAttribute('aria-label', button.title);
  };
  apply();
  button.addEventListener('click', () => {
    dark = !dark;
    apply();
    try { localStorage.setItem(key, dark ? 'dark' : 'light'); } catch { /* Use current session only. */ }
  });
}
