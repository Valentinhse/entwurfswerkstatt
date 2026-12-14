// Nur hier definierte Pfade werden in das Markup übernommen.
const paths = {
  bulb: 'M8 16C8 13 5 13 5 9a7 7 0 0 1 14 0c0 4-3 4-3 7ZM9 19h6m-5 3h4',
  file: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8ZM14 2v6h6M8 12h8m-8 4h6',
  folder: 'M2 7V5a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Zm0 2h20',
  settings:
    'M9.6 3.2 10.1 2h3.8l.9 2.5 2 .9 2.5-1.1 2.4 3.1-1.5 2.1.3 2.2 2 1.7-1.2 3.7-2.7.1-1.5 1.7-.1 2.3-3.8 1.1L11.6 20l-2.3-.4-2.1 1.3-3-2.5.9-2.4-1-2L2 13l.1-3.8 2.4-.7L5.7 6.6l-.6-2.4 3.2-1.7ZM15.5 12A3.5 3.5 0 1 1 8.5 12a3.5 3.5 0 0 1 7 0Z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.1 9a3 3 0 1 1 4.7 2.4c-1.3.8-1.8 1.1-1.8 2.2m0 3.4h.01',
  sliders:
    'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  reset: 'M3 4v6h6M3.3 10a9 9 0 1 1 .8 7',
  plus: 'M12 5v14M5 12h14',
  x: 'M6 6l12 12M18 6 6 18',
  shield: 'M12 2c-3 2-6 3-9 3v6c0 5 3 8 9 11 6-3 9-6 9-11V5c-3 0-6-1-9-3Zm-4 9 3 3 5-5',
  chevron: 'M6 9l6 6 6-6',
  sparkles:
    'M9.5 4c1.1 6.3 2.4 7.7 8.5 9-6.1 1.3-7.4 2.7-8.5 9-1.2-6.3-2.5-7.7-8.5-9 6-1.3 7.3-2.7 8.5-9ZM19 2v6m-3-3h6m-3 12v4m-2-2h4',
  bookmark: 'M6 3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v18l-6-4-6 4Z',
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  search: 'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Zm-2 5.5 5.5 5.5',
  flask: 'M8 2h8m-6 0v7L3 19a2 2 0 0 0 2 3h14a2 2 0 0 0 2-3L14 9V2M7 14h10',
  eye: 'M2 12Q12 -3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  pencil: 'M4 15 16 3a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-7 2ZM14 5l5 5M4 15l5 5',
  download: 'M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4M12 3v12m-5-5 5 5 5-5',
  print: 'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6ZM17 11.5h1',
  check: 'M4 12l5 5L20 6',
  copy: 'M9 9h12v13H9ZM15 6V2H3v13h3',
  info: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v5m0-9h.01',
};
export function icon(name) {
  return `<svg class="icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;
}
export function paintIcons() {
  for (const el of document.querySelectorAll('[data-icon]')) el.outerHTML = icon(el.dataset.icon);
}
