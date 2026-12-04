export const games = [
  { id: 'genshin', title: 'Genshin Impact', mark: 'GI' },
  { id: 'star-rail', title: 'Honkai: Star Rail', mark: 'SR' },
  { id: 'valorant', title: 'Valorant', mark: 'V' },
  { id: 'cs2', title: 'Counter-Strike 2', mark: 'CS' },
  { id: 'dota', title: 'Dota 2', mark: 'D2' },
  { id: 'minecraft', title: 'Minecraft', mark: 'MC' },
  { id: 'fortnite', title: 'Fortnite', mark: 'FN' },
];

export const gameCovers = new Map(games.map(({ id }) => [
  id, new URL(`../images/game-covers/${id}.webp`, import.meta.url).href,
]));
