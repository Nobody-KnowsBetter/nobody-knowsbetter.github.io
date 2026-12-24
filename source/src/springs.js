// One set of springs for the README films and the live page, so they move alike.
export const SPRING = {
  move:  { stiffness: 240, damping: 20, mass: 1 },   // letters and rows trading space
  lead:  { stiffness: 420, damping: 34, mass: 1 },   // front edge of the marker
  trail: { stiffness: 150, damping: 23, mass: 1 },   // back edge, so the marker stretches as it travels
  roll:  { stiffness: 150, damping: 17, mass: 1 },   // digits
  drop:  { stiffness: 200, damping: 15, mass: 1 },   // something landing
  soft:  { stiffness: 60,  damping: 15, mass: 1 },
};
