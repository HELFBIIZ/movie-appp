import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Footer from '@/components/Footer';
import SearchAndFilters from '@/components/SearchAndFilters';
import MovieCarousel from '@/components/MovieCarousel';
import ContinueWatching from '@/components/ContinueWatching';
import HomepageEngagement, { SceneChainPromo } from '@/components/HomepageEngagement';
import {
  getMoviesByReleaseStatus,
  kdramaMovies,
  movies,
  popularMovies,
  topRatedMovies,
  westernMovies,
} from '@/lib/movies';
import type { Movie } from '@/types/movie';
import { uniqueFilms } from '@/lib/catalog/identity';
import { catalogFacets, toCard } from '@/lib/catalog/query';
import { heroFeatured } from '@/lib/catalog/featured';

const facets = catalogFacets(movies);

function isVerifiedSeries(movie: Movie): boolean {
  return (
    (movie.category === 'kdrama' || movie.category === 'western') &&
    (movie.mediaType === 'tv' || (movie.episodes ?? 0) > 1 || (movie.seasons ?? 0) > 0)
  );
}

export default function Home() {
  const isAnimated = (movie: Movie) =>
    (movie.genres || []).some((genre) =>
      ['animation', 'animated', 'kids'].includes(genre.toLowerCase()),
    );
  const series = movies.filter(isVerifiedSeries);
  const trendingMovies = uniqueFilms(popularMovies.filter((movie) => !isAnimated(movie))).slice(
    0,
    8,
  );
  const newlyReleased = uniqueFilms(getMoviesByReleaseStatus('recently-released')).slice(0, 8);
  const upcoming = uniqueFilms(getMoviesByReleaseStatus('upcoming')).slice(0, 8);
  const popularTvSeries = [...series]
    .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
    .slice(0, 8);
  const newTvSeries = [...series]
    .sort((a, b) => b.year - a.year || Number(b.rating || 0) - Number(a.rating || 0))
    .slice(0, 8);
  const kdramaSeries = kdramaMovies.filter(isVerifiedSeries).slice(0, 8);
  const westernSeries = westernMovies.filter(isVerifiedSeries).slice(0, 8);
  const highlyRated = uniqueFilms(
    topRatedMovies
      .filter((movie) => !isAnimated(movie))
      .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0)),
  ).slice(0, 8);

  return (
    <main className="min-h-screen bg-[#0b0906] text-[#e9e2d3]">
      <Header />
      <Hero featured={heroFeatured(movies)} />
      <SearchAndFilters genres={facets.genres} years={facets.years} />
      <ContinueWatching />
      <MovieCarousel
        title="Эрэлттэй кинонууд"
        movies={trendingMovies.map(toCard)}
        categoryTag="popular"
        seeAllHref="/movies?category=popular"
      />
      <MovieCarousel
        title="Шинээр гарсан"
        movies={newlyReleased.map(toCard)}
        categoryTag="recently-released"
        seeAllHref="/movies?category=recently-released"
      />
      <MovieCarousel
        title="Удахгүй гарах"
        movies={upcoming.map(toCard)}
        categoryTag="upcoming"
        seeAllHref="/movies?category=upcoming"
      />
      <MovieCarousel
        title="Алдартай цувралууд"
        movies={popularTvSeries.map(toCard)}
        categoryTag="tv"
        seeAllHref="/movies"
      />
      <MovieCarousel
        title="Шинэ цувралууд"
        movies={newTvSeries.map(toCard)}
        categoryTag="tv"
        seeAllHref="/movies"
      />
      <MovieCarousel
        title="Солонгос драм"
        movies={kdramaSeries.map(toCard)}
        categoryTag="kdrama"
        seeAllHref="/movies?category=kdrama"
      />
      <MovieCarousel
        title="Барууны цувралууд"
        movies={westernSeries.map(toCard)}
        categoryTag="western"
        seeAllHref="/movies?category=western"
      />
      <MovieCarousel
        title="Өндөр үнэлгээтэй кинонууд"
        movies={highlyRated.map(toCard)}
        categoryTag="top-rated"
        seeAllHref="/movies?category=top-rated"
      />
      <section aria-label="SceneChain — кино үзэж англи хэл сурах">
        <SceneChainPromo />
        <HomepageEngagement />
      </section>
      <Footer />
    </main>
  );
}
