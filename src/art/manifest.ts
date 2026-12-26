// The real artwork: transparent WebP files in public/art, named by art id. An id listed here is drawn from its file;
// any other id falls back to the placeholder drawn in placeholder.ts.
//
// Pieces are cut out along their white border already; a plain white base at the bottom (the glue tab on the asset
// sheet) is found automatically and folded flat onto the page. Backgrounds are "bg-<name>" and stand as the wall.
export const realArt = new Set<string>([
  // ももたろう
  "ojiisan", "obaasan", "momotaro", "dog", "monkey", "pheasant", "oni", "kibidango", "flag", "knife", "peach",
  "peach-open", "treasure", "bg-momotaro-house", "bg-oni-island",
  "obaasan-knife", "kibidango-bag", "bg-river", "bg-house-inside", "bg-sea", "bg-road", "bg-momotaro-village",
  // はなさかじいさん
  "neighbor", "neighbor-ash", "shiro", "shiro-sleep", "tono", "tono-angry", "villagers", "kareki", "sakura", "usu",
  "ash", "coins", "bg-village", "bg-hanasaka-house", "bg-outskirts",
  "tono-cry", "junk", "sapling", "fire", "bg-field", "bg-village-sakura", "bg-road-sakura",
]);

export const ART_EXT = "webp";
