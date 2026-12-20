import type { Movie } from '../../types/movie';

type ReleaseOverride = Pick<Movie, 'releaseDate' | 'releaseCountry' | 'category'>;

export const releaseMetadata: Record<string, ReleaseOverride> = {
  'spider-man-brand-new-day': {
    releaseDate: '2026-07-31',
    releaseCountry: 'MN',
    category: 'released',
  },
  'the-odyssey': {
    releaseDate: '2026-07-17',
    releaseCountry: 'MN',
    category: 'released',
  },
  'avengers-doomsday': {
    releaseDate: '2026-12-18',
    releaseCountry: 'US',
    category: 'upcoming',
  },
};
