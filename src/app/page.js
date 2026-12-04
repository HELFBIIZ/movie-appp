import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Footer from '@/components/Footer';
import SearchAndFilters from '@/components/SearchAndFilters';
import MovieCarousel from '@/components/MovieCarousel';
import HomepageEngagement, { SceneChainPromo } from '@/components/HomepageEngagement';
import { movies, topRatedMovies, popularMovies, westernMovies, kdramas2026 } from '@/lib/movies';

export default function Home() {
  const isAnimated = (movie) =>
    (movie.genres || []).some((genre) =>
      ['animation', 'animated', 'kids'].includes(genre.toLowerCase()),
    );
  const trendingMovies = popularMovies.filter((movie) => !isAnimated(movie)).slice(0, 8);
  const westernSeries = westernMovies
    .filter((movie) => !isAnimated(movie) && (movie.episodes || 0) > 1)
    .slice(0, 8);
  const classics = topRatedMovies
    .filter((movie) => !isAnimated(movie) && movie.year < 2010)
    .slice(0, 8);

  return (
    <main className="min-h-screen bg-white dark:bg-slate-950">
      <Header />
      <Hero />
      <SearchAndFilters movies={movies} />
      <MovieCarousel title="Trending Movies" movies={trendingMovies} categoryTag="popular" />
      <HomepageEngagement />
      <div className="pt-2">
        <div className="container px-4 pt-8">
          <h2 className="font-display text-3xl font-semibold text-[#e9e2d3]">New TV Series</h2>
        </div>
        <MovieCarousel
          title="Western Spotlight · Series"
          movies={westernSeries}
          categoryTag="western"
        />
        <MovieCarousel title="K-Drama Spotlight · 2026" movies={kdramas2026} categoryTag="kdrama" />
      </div>
      <SceneChainPromo />
      <MovieCarousel title="Popular Classics" movies={classics} categoryTag="top-rated" />
      <Footer />
    </main>
  );
}
