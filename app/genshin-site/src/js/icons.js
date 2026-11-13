// ICONS : icônes SVG dessinées à la main (viewBox 24x24). currentColor = couleur du texte autour.
const STROKE = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const PATHS = {
  // Éléments
  Pyro: '<path fill="currentColor" d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-7 1 1 2 2 2 4 2-2 1-6 1-9z"/>',
  Hydro: '<path fill="currentColor" d="M12 2C9 7 5 10.5 5 14.5a7 7 0 0 0 14 0C19 10.5 15 7 12 2z"/>',
  Anemo: `<path ${STROKE} d="M4 9h10a3 3 0 1 0-3-3M3 14h14a3 3 0 1 1-3 3M6 19h6"/>`,
  Electro: '<path fill="currentColor" d="M13 2 4 14h6l-1 8 9-12h-6z"/>',
  Dendro: '<path fill="currentColor" d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/>',
  Cryo: `<path ${STROKE} d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7"/>`,
  Geo: '<path fill="currentColor" d="M12 2l8 10-8 10-8-10z"/>',
  // Types d'armes
  "Épée": `<path ${STROKE} d="M5 19 19 5M14 5h5v5M7 14l3 3M4 20l2-2"/>`,
  Claymore: `<path ${STROKE} d="M12 2v14M8 16h8M12 16v6M9 6l3-4 3 4"/>`,
  Lance: `<path ${STROKE} d="M4 20 18 6"/><path fill="currentColor" d="M15 2l7 1-1 7z"/>`,
  Arc: `<path ${STROKE} d="M6 3c8 3 8 15 0 18M6 3v18M6 12h14M16 9l4 3-4 3"/>`,
  Catalyseur: `<path ${STROKE} d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><circle cx="12" cy="11" r="3" ${STROKE}/>`,
  // Interface
  Livre: `<path ${STROKE} d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5"/>`,
  Artefact: `<path ${STROKE} d="M12 2l8 5v10l-8 5-8-5V7z"/><path ${STROKE} d="M12 2v20M4 7l16 10"/>`
};
// Fabrique le <svg> complet d'une icône
export const icon = (name, size = 24) =>
  `<svg class="icon" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${PATHS[name] ?? ""}</svg>`;
