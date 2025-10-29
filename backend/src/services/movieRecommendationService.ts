import { tmdbService, TMDBMovie, TMDBMovieDetails, TMDBWatchProviders } from './tmdbService';

export interface MovieRecommendation {
  id: number;
  title: string;
  year: number;
  runtime: string;
  rating: number;
  genres: string[];
  streaming: string[];
  poster: string;
  explanation: string;
  matchScore: number;
}

export interface UserFilters {
  mood: string;
  viewingMode: 'solo' | 'group';
  runtime?: string;
  services?: string[];
  groupSize?: number;
  people?: Array<{
    id: number;
    name: string;
    genres: string[];
  }>;
  dealbreakers?: string;
}

// Mood to genre mapping
const MOOD_GENRE_MAPPING = {
  cry: [18, 10749, 10751], // Drama, Romance, Family
  inspire: [18, 36, 99], // Drama, History, Documentary
  escape: [12, 14, 16, 28], // Adventure, Fantasy, Animation, Action
  laugh: [35, 10749, 16], // Comedy, Romance, Animation
  scare: [27, 53, 9648], // Horror, Thriller, Mystery
  think: [878, 18, 9648], // Science Fiction, Drama, Mystery
};

// Streaming service mapping
const STREAMING_SERVICE_MAPPING = {
  netflix: 8,
  hulu: 15,
  disney: 337,
  prime: 9,
  hbo: 31,
  apple: 2,
  paramount: 531,
  peacock: 386,
};

// Genre ID to name mapping
const GENRE_NAMES: { [key: number]: string } = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Science Fiction',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
};

class MovieRecommendationService {
  private movieCache: Map<string, TMDBMovie[]> = new Map();
  private watchProviderCache: Map<number, TMDBWatchProviders> = new Map();

  // Get movies based on mood
  async getMoviesByMood(mood: string, limit: number = 20): Promise<TMDBMovie[]> {
    const cacheKey = `mood_${mood}_${limit}`;
    
    if (this.movieCache.has(cacheKey)) {
      console.log('Using cached movies for mood:', mood);
      return this.movieCache.get(cacheKey)!;
    }

    try {
      console.log('Fetching movies from TMDB for mood:', mood);
      const genreIds = MOOD_GENRE_MAPPING[mood as keyof typeof MOOD_GENRE_MAPPING] || MOOD_GENRE_MAPPING.inspire;
      console.log('Genre IDs for mood', mood, ':', genreIds);
      const movies: TMDBMovie[] = [];

      // Fetch movies from each genre
      for (const genreId of genreIds) {
        console.log('Fetching movies for genre ID:', genreId);
        const response = await tmdbService.getMoviesByGenre(genreId, 1);
        console.log('Found', response.results.length, 'movies for genre', genreId);
        movies.push(...response.results.slice(0, Math.ceil(limit / genreIds.length)));
      }

      // Remove duplicates and sort by popularity
      const uniqueMovies = this.removeDuplicates(movies);
      const sortedMovies = uniqueMovies
        .sort((a, b) => b.popularity - a.popularity)
        .slice(0, limit);

      console.log('Final movies for mood', mood, ':', sortedMovies.length);
      this.movieCache.set(cacheKey, sortedMovies);
      return sortedMovies;
    } catch (error) {
      console.error('Error fetching movies by mood:', error);
      console.error('Error details:', error);
      return [];
    }
  }

  // Filter movies by runtime
  filterByRuntime(movies: TMDBMovie[], runtime: string): TMDBMovie[] {
    if (runtime === 'any') return movies;

    const runtimeRanges = {
      quick: [60, 90],
      standard: [90, 120],
      epic: [120, 300],
    };

    const [min, max] = runtimeRanges[runtime as keyof typeof runtimeRanges] || [0, 300];
    
    return movies.filter(movie => {
      // We'll need to get detailed info for runtime, so for now return all
      // In a real implementation, we'd fetch movie details for runtime
      return true;
    });
  }

  // Filter movies by streaming services
  async filterByStreamingServices(movies: TMDBMovie[], services: string[]): Promise<TMDBMovie[]> {
    if (!services || services.length === 0) return movies;

    const filteredMovies: TMDBMovie[] = [];

    for (const movie of movies) {
      try {
        const watchProviders = await this.getWatchProviders(movie.id);
        const availableServices = this.extractAvailableServices(watchProviders);
        
        const hasRequiredService = services.some(service => 
          availableServices.includes(service.toLowerCase())
        );

        if (hasRequiredService) {
          filteredMovies.push(movie);
        }
      } catch (error) {
        console.error(`Error checking streaming for movie ${movie.id}:`, error);
        // Include movie if we can't check streaming
        filteredMovies.push(movie);
      }
    }

    return filteredMovies;
  }

  // Analyze group preferences
  analyzeGroupPreferences(movies: TMDBMovie[], people: Array<{ genres: string[] }>): TMDBMovie[] {
    if (!people || people.length === 0) return movies;

    return movies.map(movie => {
      const matchScore = this.calculateGroupMatchScore(movie, people);
      return { ...movie, matchScore };
    }).sort((a, b) => (b as any).matchScore - (a as any).matchScore);
  }

  // Calculate group match score
  private calculateGroupMatchScore(movie: TMDBMovie, people: Array<{ genres: string[] }>): number {
    const movieGenres = movie.genre_ids.map(id => GENRE_NAMES[id] || 'Unknown');
    
    let totalScore = 0;
    let personCount = 0;

    for (const person of people) {
      if (person.genres.length === 0) continue;
      
      personCount++;
      const personGenreMatches = person.genres.filter(genre => 
        movieGenres.some(movieGenre => 
          movieGenre.toLowerCase().includes(genre.toLowerCase()) ||
          genre.toLowerCase().includes(movieGenre.toLowerCase())
        )
      ).length;
      
      const personScore = personGenreMatches / person.genres.length;
      totalScore += personScore;
    }

    return personCount > 0 ? totalScore / personCount : 0;
  }

  // Apply dealbreaker filters
  filterByDealbreakers(movies: TMDBMovie[], dealbreakers: string): TMDBMovie[] {
    if (!dealbreakers) return movies;

    const avoidGenres = this.extractAvoidGenres(dealbreakers);
    if (avoidGenres.length === 0) return movies;

    return movies.filter(movie => {
      const movieGenres = movie.genre_ids.map(id => GENRE_NAMES[id] || 'Unknown');
      return !movieGenres.some(genre => 
        avoidGenres.some(avoidGenre => 
          genre.toLowerCase().includes(avoidGenre.toLowerCase()) ||
          avoidGenre.toLowerCase().includes(genre.toLowerCase())
        )
      );
    });
  }

  // Extract genres to avoid from dealbreakers text
  private extractAvoidGenres(dealbreakers: string): string[] {
    const avoidKeywords = [
      'horror', 'scary', 'gore', 'blood', 'violence',
      'sad', 'depressing', 'tragic', 'drama',
      'romance', 'romantic', 'love',
      'action', 'fighting', 'war',
      'comedy', 'funny', 'humor',
      'documentary', 'doc',
      'animation', 'cartoon', 'anime',
      'foreign', 'subtitles'
    ];

    const text = dealbreakers.toLowerCase();
    return avoidKeywords.filter(keyword => text.includes(keyword));
  }

  // Get watch providers for a movie
  private async getWatchProviders(movieId: number): Promise<TMDBWatchProviders> {
    if (this.watchProviderCache.has(movieId)) {
      return this.watchProviderCache.get(movieId)!;
    }

    try {
      const providers = await tmdbService.getWatchProviders(movieId);
      this.watchProviderCache.set(movieId, providers);
      return providers;
    } catch (error) {
      console.error(`Error fetching watch providers for movie ${movieId}:`, error);
      return { results: {} };
    }
  }

  // Extract available streaming services
  private extractAvailableServices(watchProviders: TMDBWatchProviders): string[] {
    const services: string[] = [];
    const usProviders = watchProviders.results.US;

    if (usProviders) {
      if (usProviders.flatrate) {
        services.push(...usProviders.flatrate.map(p => p.provider_name.toLowerCase()));
      }
      if (usProviders.rent) {
        services.push(...usProviders.rent.map(p => p.provider_name.toLowerCase()));
      }
      if (usProviders.buy) {
        services.push(...usProviders.buy.map(p => p.provider_name.toLowerCase()));
      }
    }

    return services;
  }

  // Remove duplicate movies
  private removeDuplicates(movies: TMDBMovie[]): TMDBMovie[] {
    const seen = new Set<number>();
    return movies.filter(movie => {
      if (seen.has(movie.id)) {
        return false;
      }
      seen.add(movie.id);
      return true;
    });
  }

  // Convert TMDB movie to our format
  async convertToRecommendation(movie: TMDBMovie & { matchScore?: number }): Promise<MovieRecommendation> {
    try {
      const details = await tmdbService.getMovieDetails(movie.id);
      const watchProviders = await this.getWatchProviders(movie.id);
      const availableServices = this.extractAvailableServices(watchProviders);

      return {
        id: movie.id,
        title: movie.title,
        year: new Date(movie.release_date).getFullYear(),
        runtime: `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m`,
        rating: Math.round(movie.vote_average * 10) / 10,
        genres: details.genres.map(g => g.name),
        streaming: availableServices,
        poster: tmdbService.getPosterUrl(movie.poster_path),
        explanation: this.generateExplanation(movie, details),
        matchScore: movie.matchScore || 0,
      };
    } catch (error) {
      console.error(`Error converting movie ${movie.id}:`, error);
      // Return basic info if detailed fetch fails
      return {
        id: movie.id,
        title: movie.title,
        year: new Date(movie.release_date).getFullYear(),
        runtime: 'Unknown',
        rating: Math.round(movie.vote_average * 10) / 10,
        genres: movie.genre_ids.map(id => GENRE_NAMES[id] || 'Unknown'),
        streaming: [],
        poster: tmdbService.getPosterUrl(movie.poster_path),
        explanation: 'A great movie recommendation for your mood!',
        matchScore: movie.matchScore || 0,
      };
    }
  }

  // Generate explanation for why this movie matches the mood
  private generateExplanation(movie: TMDBMovie, details: TMDBMovieDetails): string {
    const explanations = {
      cry: [
        "This emotional journey will touch your heart and bring tears to your eyes.",
        "A deeply moving story that explores the human condition and will make you cry.",
        "This powerful drama will take you on an emotional rollercoaster.",
      ],
      inspire: [
        "This inspiring story will motivate and uplift you.",
        "A tale of triumph and perseverance that will inspire you to greatness.",
        "This motivational film will fill you with hope and determination.",
      ],
      escape: [
        "This adventure will transport you to another world and help you escape reality.",
        "An immersive experience that will take you on an incredible journey.",
        "This fantasy adventure will help you escape into a magical world.",
      ],
      laugh: [
        "This hilarious comedy will have you laughing from start to finish.",
        "A lighthearted and funny film that will brighten your day.",
        "This comedy will bring joy and laughter to your evening.",
      ],
      scare: [
        "This horror film will send chills down your spine and keep you on edge.",
        "A terrifying experience that will have you jumping at every sound.",
        "This scary movie will give you the frights you're looking for.",
      ],
      think: [
        "This thought-provoking film will challenge your mind and make you think deeply.",
        "A complex story that will engage your intellect and spark discussion.",
        "This philosophical film will make you ponder life's big questions.",
      ],
    };

    const moodExplanations = explanations.inspire; // Default to inspire for now
    return moodExplanations[Math.floor(Math.random() * moodExplanations.length)];
  }

  // Main recommendation method
  async getRecommendations(filters: UserFilters): Promise<{
    movie: MovieRecommendation;
    alternatives: MovieRecommendation[];
  }> {
    try {
      console.log('Starting recommendation process for mood:', filters.mood);
      
      // 1. Get movies by mood
      let movies = await this.getMoviesByMood(filters.mood, 50);
      console.log('Movies after mood filter:', movies.length);

      if (movies.length === 0) {
        console.log('No movies found for mood, this might be an issue');
        throw new Error('No movies found for the specified mood');
      }

      // 2. Filter by runtime (if specified)
      if (filters.runtime) {
        movies = this.filterByRuntime(movies, filters.runtime);
        console.log('Movies after runtime filter:', movies.length);
      }

      // 3. Filter by streaming services
      if (filters.services && filters.services.length > 0) {
        movies = await this.filterByStreamingServices(movies, filters.services);
        console.log('Movies after streaming filter:', movies.length);
      }

      // 4. Apply group preferences
      if (filters.viewingMode === 'group' && filters.people) {
        movies = this.analyzeGroupPreferences(movies, filters.people);
        console.log('Movies after group preferences:', movies.length);
      }

      // 5. Apply dealbreakers
      if (filters.dealbreakers) {
        movies = this.filterByDealbreakers(movies, filters.dealbreakers);
        console.log('Movies after dealbreakers filter:', movies.length);
      }

      // 6. Convert to recommendations
      console.log('Converting', movies.length, 'movies to recommendations');
      const recommendations = await Promise.all(
        movies.slice(0, 10).map(movie => this.convertToRecommendation(movie))
      );

      // 7. Sort by match score and rating
      recommendations.sort((a, b) => {
        if (a.matchScore !== b.matchScore) {
          return b.matchScore - a.matchScore;
        }
        return b.rating - a.rating;
      });

      console.log('Final recommendations:', recommendations.length);
      console.log('Top movie:', recommendations[0]?.title);

      return {
        movie: recommendations[0],
        alternatives: recommendations.slice(1, 4), // Top 3 alternatives
      };
    } catch (error) {
      console.error('Error getting recommendations:', error);
      throw error;
    }
  }
}

export const movieRecommendationService = new MovieRecommendationService();
export default MovieRecommendationService;
