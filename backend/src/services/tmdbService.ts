import axios from 'axios';

const TMDB_BASE_URL = 'https://api.themoviedb.org/3';
const TMDB_IMAGE_BASE_URL = 'https://image.tmdb.org/t/p';

export interface TMDBMovie {
  id: number;
  title: string;
  overview: string;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  adult: boolean;
  video: boolean;
  original_language: string;
  original_title: string;
  genre_ids: number[];
  backdrop_path: string | null;
  poster_path: string | null;
  media_type?: string;
}

export interface TMDBGenre {
  id: number;
  name: string;
}

export interface TMDBMovieDetails extends TMDBMovie {
  runtime: number;
  genres: TMDBGenre[];
  production_companies: Array<{
    id: number;
    name: string;
    logo_path: string | null;
  }>;
  production_countries: Array<{
    iso_3166_1: string;
    name: string;
  }>;
  spoken_languages: Array<{
    english_name: string;
    iso_639_1: string;
    name: string;
  }>;
  status: string;
  tagline: string;
  budget: number;
  revenue: number;
  homepage: string | null;
  imdb_id: string | null;
}

export interface TMDBWatchProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string;
  display_priority: number;
}

export interface TMDBWatchProviders {
  results: {
    [countryCode: string]: {
      link: string;
      flatrate?: TMDBWatchProvider[];
      rent?: TMDBWatchProvider[];
      buy?: TMDBWatchProvider[];
    };
  };
}

class TMDBService {
  private apiKey: string | null = null;
  private accessToken: string | null = null;
  private initialized: boolean = false;

  private initialize() {
    if (this.initialized) return;
    
    this.apiKey = process.env.TMDB_API_KEY || '';
    this.accessToken = process.env.TMDB_ACCESS_TOKEN || '';
    
    console.log('TMDB API Key:', this.apiKey ? 'Found' : 'Missing');
    console.log('TMDB Access Token:', this.accessToken ? 'Found' : 'Missing');
    
    if (!this.apiKey || !this.accessToken) {
      console.error('TMDB API credentials not found in environment variables');
      console.error('Available env vars:', Object.keys(process.env).filter(key => key.includes('TMDB')));
      throw new Error('TMDB API credentials not found in environment variables');
    }
    
    this.initialized = true;
  }

  private getHeaders() {
    this.initialize();
    return {
      'Authorization': `Bearer ${this.accessToken}`,
      'Content-Type': 'application/json',
    };
  }

  // Get popular movies
  async getPopularMovies(page: number = 1): Promise<{ results: TMDBMovie[]; total_pages: number }> {
    this.initialize();
    try {
      const response = await axios.get(
        `${TMDB_BASE_URL}/movie/popular?api_key=${this.apiKey}&page=${page}`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching popular movies:', error);
      throw error;
    }
  }

  // Search movies by query
  async searchMovies(query: string, page: number = 1): Promise<{ results: TMDBMovie[]; total_pages: number }> {
    this.initialize();
    try {
      const response = await axios.get(
        `${TMDB_BASE_URL}/search/movie?api_key=${this.apiKey}&query=${encodeURIComponent(query)}&page=${page}`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error searching movies:', error);
      throw error;
    }
  }

  // Get movie details by ID
  async getMovieDetails(movieId: number): Promise<TMDBMovieDetails> {
    this.initialize();
    try {
      const response = await axios.get(
        `${TMDB_BASE_URL}/movie/${movieId}?api_key=${this.apiKey}`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching movie details:', error);
      throw error;
    }
  }

  // Get movies by genre
  async getMoviesByGenre(genreId: number, page: number = 1): Promise<{ results: TMDBMovie[]; total_pages: number }> {
    this.initialize();
    try {
      const response = await axios.get(
        `${TMDB_BASE_URL}/discover/movie?api_key=${this.apiKey}&with_genres=${genreId}&page=${page}`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching movies by genre:', error);
      throw error;
    }
  }

  // Get watch providers for a movie
  async getWatchProviders(movieId: number): Promise<TMDBWatchProviders> {
    this.initialize();
    try {
      const response = await axios.get(
        `${TMDB_BASE_URL}/movie/${movieId}/watch/providers?api_key=${this.apiKey}`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching watch providers:', error);
      throw error;
    }
  }

  // Get all genres
  async getGenres(): Promise<{ genres: TMDBGenre[] }> {
    this.initialize();
    try {
      const response = await axios.get(
        `${TMDB_BASE_URL}/genre/movie/list?api_key=${this.apiKey}`,
        { headers: this.getHeaders() }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching genres:', error);
      throw error;
    }
  }

  // Get image URL
  getImageUrl(path: string | null, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w500'): string {
    if (!path) return '';
    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
  }

  // Get poster URL
  getPosterUrl(path: string | null, size: 'w92' | 'w154' | 'w185' | 'w342' | 'w500' | 'w780' | 'original' = 'w500'): string {
    return this.getImageUrl(path, size);
  }

  // Get backdrop URL
  getBackdropUrl(path: string | null, size: 'w300' | 'w780' | 'w1280' | 'original' = 'w780'): string {
    if (!path) return '';
    return `${TMDB_IMAGE_BASE_URL}/${size}${path}`;
  }
}

export const tmdbService = new TMDBService();
export default TMDBService;
