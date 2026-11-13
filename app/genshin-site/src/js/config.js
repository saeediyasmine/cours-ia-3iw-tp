// CONFIG : constantes partagées par tout le site (un seul endroit à modifier).

// Nom affiché pour chaque élément (la clé est celle utilisée dans les données)
export const ELEMENT_LABELS = {
  Pyro: "Pyro", Hydro: "Hydro", Anemo: "Anémo", Electro: "Électro", Dendro: "Dendro", Cryo: "Cryo", Geo: "Géo"
};
// Même ordre que Date.getDay() : 0 = dimanche
export const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

// Libellés de la première option des menus déroulants (= "pas de filtre")
export const ALL_WEAPONS = "Toutes les armes";
export const ALL_TYPES = "Tous les types";
export const ALL_RARITIES = "Toutes raretés";
export const RARITY_LABELS = ["5 étoiles", "4 étoiles", "3 étoiles", "2 étoiles", "1 étoile"];


export const PAGE_ROWS = { characters: 3, weapons: 3, artifacts: 3, resources: 2 };

export const SORT_OPTIONS = ["Nom (A à Z)", "Rareté (5 étoiles d'abord)", "Élément"];

export const elementLabel = (el) => ELEMENT_LABELS[el] ?? el;
export const elementClass = (el) => `el-${el.toLowerCase()}`; 
