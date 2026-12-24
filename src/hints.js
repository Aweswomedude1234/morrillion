export const HINTS = {
  dorms: 'Towers, halls and houses all count.', libraries: 'Branch libraries, special collections and reading rooms count.',
  buildings: 'Halls, labs, stadiums and arenas count.', neighborhoods: 'Columbus neighborhoods and nearby suburbs both count.',
  food: 'Local spots and Ohio-born chains count.', majors: 'Any undergrad major or program area.',
  traditions: 'Songs, chants, game-day rituals and campus lore.', alumni: 'Athletes, artists, writers and business people.',
  columbus: 'Museums, parks, venues and landmarks.', sports: 'Men’s or women’s varsity teams.', streets: 'Avenues, roads and alleys near campus.',
}
export const EXTRA = [
  { id: 'labs', q: 'Name a campus building with “Lab” in its official name', hint: 'Laboratory or Laboratories counts.',
    tiers: { 1: ['Scott Laboratory|Scott Lab', 'Smith Laboratory|Smith Lab'], 2: ['Dreese Laboratories|Dreese Labs|Dreese', 'Caldwell Laboratory|Caldwell Lab|Caldwell'], 3: ['Mendenhall Laboratory|Mendenhall Lab|Mendenhall', 'Celeste Laboratory|Celeste Lab|Celeste'], 4: ['Koffolt Laboratories|Koffolt', 'Fontana Laboratories|Fontana'] } },
]
