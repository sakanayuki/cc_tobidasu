// The real artwork, when it exists. Put a transparent PNG at public/art/<id>.png and add the id here: the book then
// uses it in place of the placeholder drawn in placeholder.ts. Backgrounds take "bg-<background>" ids and should be
// 2:1 (for example 2000×1000): the left half stands on the left page and the right half on the right; pieces are cut out automatically with a white border, so draw them on transparency.
//
// Example: export const realArt = new Set(["ojiisan", "bg-village"]);
export const realArt = new Set<string>([]);
