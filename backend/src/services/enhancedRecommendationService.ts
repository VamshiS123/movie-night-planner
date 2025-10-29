import { tmdbService, TMDBMovie } from './tmdbService';

export interface UserPreferences {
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
  dealbreakers?: string[];
}

export interface EnhancedMovieRecommendation {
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
  overview: string;
  releaseDate: string;
}

// Enhanced mood to genre mapping with more specific genres
const ENHANCED_MOOD_MAPPING = {
  cry: {
    genres: [18, 10749, 10751, 36], // Drama, Romance, Family, History
    keywords: ['emotional', 'heartbreaking', 'touching', 'moving', 'tearjerker'],
    searchTerms: ['The Shawshank Redemption', 'Forrest Gump', 'Titanic', 'The Green Mile']
  },
  inspire: {
    genres: [18, 36, 99, 12], // Drama, History, Documentary, Adventure
    keywords: ['inspirational', 'motivational', 'triumph', 'success', 'overcome'],
    searchTerms: ['Rocky', 'The Pursuit of Happyness', 'Good Will Hunting', 'Dead Poets Society']
  },
  escape: {
    genres: [12, 14, 16, 28, 878], // Adventure, Fantasy, Animation, Action, Sci-Fi
    keywords: ['adventure', 'fantasy', 'escape', 'journey', 'epic'],
    searchTerms: ['The Lord of the Rings', 'Avatar', 'Star Wars', 'Indiana Jones']
  },
  laugh: {
    genres: [35, 10749, 16, 12], // Comedy, Romance, Animation, Drama
    keywords: ['comedy', 'funny', 'hilarious', 'humor', 'laugh'],
    searchTerms: ['The Hangover', 'Superbad', 'Anchorman', 'Dumb and Dumber']
  },
  scare: {
    genres: [27, 53, 9648, 14], // Horror, Thriller, Mystery, Fantasy
    keywords: ['horror', 'scary', 'thriller', 'suspense', 'frightening'],
    searchTerms: ['The Exorcist', 'The Shining', 'Halloween', 'A Nightmare on Elm Street']
  },
  think: {
    genres: [878, 18, 9648, 53], // Sci-Fi, Drama, Mystery, Thriller
    keywords: ['thought-provoking', 'philosophical', 'complex', 'intellectual', 'mind-bending'],
    searchTerms: ['Inception', 'The Matrix', 'Blade Runner', 'Interstellar']
  }
};

// Genre ID to name mapping
const GENRE_NAMES: { [key: number]: string } = {
  28: 'Action', 12: 'Adventure', 16: 'Animation', 35: 'Comedy', 80: 'Crime',
  99: 'Documentary', 18: 'Drama', 10751: 'Family', 14: 'Fantasy', 36: 'History',
  27: 'Horror', 10402: 'Music', 9648: 'Mystery', 10749: 'Romance', 878: 'Science Fiction',
  10770: 'TV Movie', 53: 'Thriller', 10752: 'War', 37: 'Western'
};

class EnhancedRecommendationService {
  private movieCache: Map<string, TMDBMovie[]> = new Map();
  private watchProviderCache: Map<number, any> = new Map();

  // Get movies using multiple TMDB search strategies
  async getMoviesByMood(mood: string, limit: number = 30): Promise<TMDBMovie[]> {
    const cacheKey = `enhanced_${mood}_${limit}`;
    
    // Temporarily disable caching to debug
    // if (this.movieCache.has(cacheKey)) {
    //   console.log('Using cached movies for mood:', mood);
    //   return this.movieCache.get(cacheKey)!;
    // }

    try {
      console.log('🔍 Enhanced search for mood:', mood);
      const moodConfig = ENHANCED_MOOD_MAPPING[mood as keyof typeof ENHANCED_MOOD_MAPPING] || ENHANCED_MOOD_MAPPING.inspire;
      const allMovies: TMDBMovie[] = [];
      const seenIds = new Set<number>();

      // 1. Search by text queries (reduced priority due to poor results)
      console.log(`🔍 Searching with terms: ${moodConfig.searchTerms.join(', ')}`);
      for (const searchTerm of moodConfig.searchTerms.slice(0, 3)) { // Use first 3 terms
        try {
          console.log(`🔍 Searching for: "${searchTerm}"`);
          const searchResults = await tmdbService.searchMovies(searchTerm, 5); // Increased to 5 pages
          console.log(`📊 Found ${searchResults.results.length} results for "${searchTerm}"`);
          for (const movie of searchResults.results) {
            if (!seenIds.has(movie.id) && movie.vote_average >= 7.0 && movie.vote_count > 100) { // High quality filter
              allMovies.push(movie);
              seenIds.add(movie.id);
              console.log(`✅ Added: ${movie.title} (${movie.vote_average}, ${movie.vote_count} votes)`);
            }
          }
        } catch (error) {
          console.error(`Error searching for "${searchTerm}":`, error);
        }
      }

      // 2. Search by genres (primary method)
      for (const genreId of moodConfig.genres) {
        try {
          console.log(`🔍 Searching genre ${genreId} (${GENRE_NAMES[genreId]})`);
          const genreResults = await tmdbService.getMoviesByGenre(genreId, 15); // Increased to 15 pages
          console.log(`📊 Found ${genreResults.results.length} results for genre ${genreId}`);
          for (const movie of genreResults.results) {
            if (!seenIds.has(movie.id) && movie.vote_average >= 7.0 && movie.vote_count > 100) { // High quality filter
              allMovies.push(movie);
              seenIds.add(movie.id);
              console.log(`✅ Added: ${movie.title} (${movie.vote_average}, ${movie.vote_count} votes)`);
            }
          }
        } catch (error) {
          console.error(`Error searching genre ${genreId}:`, error);
        }
      }

      // 3. Get popular movies as additional source (limited)
      try {
        console.log(`🔍 Getting popular movies...`);
        const popularResults = await tmdbService.getPopularMovies(8); // Increased to 8 pages
        console.log(`📊 Found ${popularResults.results.length} popular movies`);
        let popularCount = 0;
        for (const movie of popularResults.results) {
          if (!seenIds.has(movie.id) && movie.vote_average >= 7.0 && movie.vote_count > 100 && popularCount < 30) { // High quality filter
            allMovies.push(movie);
            seenIds.add(movie.id);
            popularCount++;
            console.log(`✅ Added: ${movie.title} (${movie.vote_average}, ${movie.vote_count} votes)`);
          }
        }
      } catch (error) {
        console.error('Error fetching popular movies:', error);
      }

      // If we don't have enough high-quality movies, add some good ones with lower thresholds
      if (allMovies.length < 20) {
        console.log(`⚠️ Only found ${allMovies.length} high-quality movies, adding more with lower thresholds...`);
        
        // Add more movies with slightly lower quality thresholds
        for (const genreId of moodConfig.genres) {
          try {
            const genreResults = await tmdbService.getMoviesByGenre(genreId, 5);
            for (const movie of genreResults.results) {
              if (!seenIds.has(movie.id) && movie.vote_average >= 6.5 && movie.vote_count > 50) {
                allMovies.push(movie);
                seenIds.add(movie.id);
                console.log(`✅ Added fallback: ${movie.title} (${movie.vote_average}, ${movie.vote_count} votes)`);
                if (allMovies.length >= 50) break;
              }
            }
          } catch (error) {
            console.error(`Error in fallback genre search ${genreId}:`, error);
          }
          if (allMovies.length >= 50) break;
        }
      }

      // Sort by rating first, then popularity, with some randomization
      const sortedMovies = allMovies
        .sort((a, b) => {
          // Primary sort: rating (higher is better)
          if (Math.abs(a.vote_average - b.vote_average) > 0.5) {
            return b.vote_average - a.vote_average;
          }
          // Secondary sort: popularity (higher is better)
          if (Math.abs(a.popularity - b.popularity) > 10) {
            return b.popularity - a.popularity;
          }
          // Tertiary sort: add some randomization for variety
          return Math.random() - 0.5;
        })
        .slice(0, limit);

      console.log(`📊 Found ${sortedMovies.length} movies for mood: ${mood}`);
      console.log(`🎬 Top 5 movies:`, sortedMovies.slice(0, 5).map(m => `${m.title} (${m.vote_average})`));
      this.movieCache.set(cacheKey, sortedMovies);
      return sortedMovies;
    } catch (error) {
      console.error('Error in enhanced mood search:', error);
      return [];
    }
  }

  // Filter movies by runtime
  async filterByRuntime(movies: TMDBMovie[], runtime: string): Promise<TMDBMovie[]> {
    if (runtime === 'any') return movies;

    console.log(`🔍 Filtering by runtime: ${runtime}`);
    const filteredMovies: TMDBMovie[] = [];
    
    // Define runtime ranges
    const runtimeRanges = {
      'quick': { min: 0, max: 90 },      // Under 1.5 hours
      'standard': { min: 90, max: 150 }, // 1.5 - 2.5 hours
      'epic': { min: 150, max: 999 }     // Over 2.5 hours
    };

    const range = runtimeRanges[runtime as keyof typeof runtimeRanges];
    if (!range) return movies;

    // Check runtime for more movies to get better results
    const moviesToCheck = movies.slice(0, 100);
    
    for (const movie of moviesToCheck) {
      try {
        const details = await tmdbService.getMovieDetails(movie.id);
        const movieRuntime = details.runtime;
        
        if (movieRuntime >= range.min && movieRuntime <= range.max) {
          filteredMovies.push(movie);
          console.log(`✅ ${movie.title}: ${movieRuntime}min (${runtime})`);
        } else {
          console.log(`❌ ${movie.title}: ${movieRuntime}min (not ${runtime})`);
        }
      } catch (error) {
        console.error(`Error checking runtime for ${movie.title}:`, error);
        // Include movie if we can't check runtime to avoid over-filtering
        filteredMovies.push(movie);
      }
    }

    // If runtime filter is too restrictive, include more movies
    if (filteredMovies.length < 15) {
      console.log(`⚠️ Runtime filter too restrictive (${filteredMovies.length} movies), including more...`);
      const additionalMovies = movies.slice(100, 200);
      filteredMovies.push(...additionalMovies);
    }

    console.log(`📊 Runtime filter: ${filteredMovies.length} movies for ${runtime}`);
    return filteredMovies;
  }

  // Filter by streaming services
  async filterByStreamingServices(movies: TMDBMovie[], services: string[]): Promise<TMDBMovie[]> {
    if (!services || services.length === 0) return movies;

    const filteredMovies: TMDBMovie[] = [];
    const moviesToCheck = movies.slice(0, 30); // Check more movies

    console.log(`🔍 Checking streaming availability for ${moviesToCheck.length} movies...`);

    for (const movie of moviesToCheck) {
      try {
        const watchProviders = await this.getWatchProviders(movie.id);
        const availableServices = this.extractStreamingServices(watchProviders);
        
        const hasRequiredService = services.some(service => 
          availableServices.some(available => 
            available.toLowerCase().includes(service.toLowerCase()) ||
            service.toLowerCase().includes(available.toLowerCase())
          )
        );

        if (hasRequiredService) {
          filteredMovies.push(movie);
          console.log(`✅ ${movie.title} available on: ${availableServices.join(', ')}`);
        } else {
          // If no streaming info available, include the movie anyway to avoid over-filtering
          if (availableServices.length === 0) {
            filteredMovies.push(movie);
            console.log(`⚠️ ${movie.title} - no streaming info, including anyway`);
          } else {
            console.log(`❌ ${movie.title} not available on requested services`);
          }
        }
      } catch (error) {
        console.error(`Error checking streaming for movie ${movie.id}:`, error);
        // Include movie if we can't check streaming to avoid over-filtering
        filteredMovies.push(movie);
        console.log(`⚠️ Including ${movie.title} due to streaming check error`);
      }
    }

    console.log(`📊 Streaming filter: ${filteredMovies.length}/${moviesToCheck.length} movies available`);
    
    // If streaming filter is too restrictive, return more movies
    if (filteredMovies.length < 5) {
      console.log(`⚠️ Streaming filter too restrictive (${filteredMovies.length} movies), including more movies...`);
      const additionalMovies = movies.slice(30, 50); // Get more movies
      filteredMovies.push(...additionalMovies);
      console.log(`📊 After fallback: ${filteredMovies.length} movies total`);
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
  filterByDealbreakers(movies: TMDBMovie[], dealbreakers: string[]): TMDBMovie[] {
    if (!dealbreakers || dealbreakers.length === 0) return movies;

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
  private extractAvoidGenres(dealbreakers: string[]): string[] {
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

    if (!dealbreakers || dealbreakers.length === 0) return [];
    
    const text = dealbreakers.join(' ').toLowerCase();
    return avoidKeywords.filter(keyword => text.includes(keyword));
  }

  // Get watch providers for a movie
  private async getWatchProviders(movieId: number): Promise<any> {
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
  private extractStreamingServices(watchProviders: any): string[] {
    const services: string[] = [];
    const usProviders = watchProviders.results?.US;

    if (usProviders) {
      if (usProviders.flatrate) {
        services.push(...usProviders.flatrate.map((p: any) => p.provider_name));
      }
      if (usProviders.rent) {
        services.push(...usProviders.rent.map((p: any) => p.provider_name));
      }
      if (usProviders.buy) {
        services.push(...usProviders.buy.map((p: any) => p.provider_name));
      }
    }

    return [...new Set(services)]; // Remove duplicates
  }

  // Convert TMDB movie to our format
  async convertToRecommendation(
    movie: TMDBMovie & { matchScore?: number },
    preferences: UserPreferences
  ): Promise<EnhancedMovieRecommendation> {
    try {
      // Get detailed movie info
      const details = await tmdbService.getMovieDetails(movie.id);
      
      // Get streaming providers
      const watchProviders = await this.getWatchProviders(movie.id);
      const availableServices = this.extractStreamingServices(watchProviders);

      // Filter by user's preferred services
      const userServices = preferences.services || [];
      const matchingServices = userServices.length > 0 
        ? availableServices.filter(service => 
            userServices.some(userService => 
              service.toLowerCase().includes(userService.toLowerCase())
            )
          )
        : availableServices;

      return {
        id: movie.id,
        title: movie.title,
        year: new Date(movie.release_date).getFullYear(),
        runtime: details.runtime > 0 ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m` : 'Unknown',
        rating: Math.round(movie.vote_average * 10) / 10,
        genres: details.genres.map(g => g.name),
        streaming: matchingServices,
        poster: tmdbService.getPosterUrl(movie.poster_path),
        explanation: this.generateExplanation(movie, preferences),
        matchScore: movie.matchScore || 0,
        overview: movie.overview,
        releaseDate: movie.release_date
      };
    } catch (error) {
      console.error(`Error converting movie ${movie.id}:`, error);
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
        overview: movie.overview || 'No overview available',
        releaseDate: movie.release_date
      };
    }
  }

  // Generate personalized explanation
  private generateExplanation(movie: TMDBMovie, preferences: UserPreferences): string {
    const explanations = {
      cry: [
        "This emotional journey will touch your heart and bring tears to your eyes.",
        "A deeply moving story that explores the human condition and will make you cry.",
        "This powerful drama will take you on an emotional rollercoaster."
      ],
      inspire: [
        "This inspiring story will motivate and uplift you.",
        "A tale of triumph and perseverance that will inspire you to greatness.",
        "This motivational film will fill you with hope and determination."
      ],
      escape: [
        "This adventure will transport you to another world and help you escape reality.",
        "An immersive experience that will take you on an incredible journey.",
        "This fantasy adventure will help you escape into a magical world."
      ],
      laugh: [
        "This hilarious comedy will have you laughing from start to finish.",
        "A lighthearted and funny film that will brighten your day.",
        "This comedy will bring joy and laughter to your evening."
      ],
      scare: [
        "This horror film will send chills down your spine and keep you on edge.",
        "A terrifying experience that will have you jumping at every sound.",
        "This scary movie will give you the frights you're looking for."
      ],
      think: [
        "This thought-provoking film will challenge your mind and make you think deeply.",
        "A complex story that will engage your intellect and spark discussion.",
        "This philosophical film will make you ponder life's big questions."
      ]
    };

    const moodExplanations = explanations[preferences.mood as keyof typeof explanations] || explanations.inspire;
    return moodExplanations[Math.floor(Math.random() * moodExplanations.length)];
  }

  // Main recommendation method
  async getEnhancedRecommendations(preferences: UserPreferences): Promise<{
    movie: EnhancedMovieRecommendation;
    alternatives: EnhancedMovieRecommendation[];
    searchInfo: string;
  }> {
    try {
      console.log('🎬 Starting enhanced recommendation process...');
      
      // 1. Get movies by mood with enhanced search
      let movies = await this.getMoviesByMood(preferences.mood, 1000); // Increased to 1000
      console.log(`Found ${movies.length} movies for mood: ${preferences.mood}`);

      if (movies.length === 0) {
        throw new Error('No movies found for the specified mood');
      }

      // 2. Filter by runtime (if specified)
      if (preferences.runtime && preferences.runtime !== 'any') {
        movies = await this.filterByRuntime(movies, preferences.runtime);
        console.log(`After runtime filter: ${movies.length} movies`);
      }

      // 3. Filter by streaming services
      if (preferences.services && preferences.services.length > 0) {
        movies = await this.filterByStreamingServices(movies, preferences.services);
        console.log(`After streaming filter: ${movies.length} movies`);
      }

      // 4. Apply group preferences
      if (preferences.viewingMode === 'group' && preferences.people) {
        movies = this.analyzeGroupPreferences(movies, preferences.people);
        console.log(`After group analysis: ${movies.length} movies`);
      }

      // 5. Apply dealbreakers
      if (preferences.dealbreakers) {
        movies = this.filterByDealbreakers(movies, preferences.dealbreakers);
        console.log(`After dealbreakers filter: ${movies.length} movies`);
      }

      // 6. Convert to recommendations
      console.log('Converting movies to recommendations...');
      const moviesToConvert = movies.slice(0, 30); // Convert more movies for better variety
      const recommendations = await Promise.all(
        moviesToConvert.map(movie => this.convertToRecommendation(movie, preferences))
      );

      // 7. Sort by match score and rating with better randomization
      recommendations.sort((a, b) => {
        // Primary: match score (if available)
        if (a.matchScore !== b.matchScore) {
          return b.matchScore - a.matchScore;
        }
        // Secondary: rating
        if (Math.abs(a.rating - b.rating) > 0.5) {
          return b.rating - a.rating;
        }
        // Tertiary: randomization for variety
        return Math.random() - 0.5;
      });

      console.log('✅ Enhanced recommendations complete!');
      console.log(`📊 Generated ${recommendations.length} recommendations`);
      console.log('Top movie:', recommendations[0]?.title, 'Score:', recommendations[0]?.matchScore);

      return {
        movie: recommendations[0],
        alternatives: recommendations.slice(1, 7), // Return 6 alternatives instead of 5
        searchInfo: `Found ${movies.length} movies using enhanced TMDB search for "${preferences.mood}" mood`
      };
    } catch (error) {
      console.error('Error in enhanced recommendations:', error);
      throw error;
    }
  }
}

export const enhancedRecommendationService = new EnhancedRecommendationService();
export default EnhancedRecommendationService;
