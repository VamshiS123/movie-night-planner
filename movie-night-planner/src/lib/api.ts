const API_BASE_URL = 'http://localhost:3001';

export interface ApiResponse<T> {
  data?: T;
  message?: string;
  status?: string;
  timestamp?: string;
}

export interface MoodsResponse {
  moods: string[];
}

export interface HealthResponse {
  status: string;
  message: string;
  timestamp: string;
}

class ApiService {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseURL}${endpoint}`;
    
    const defaultOptions: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include', // For CORS
    };

    const config = { ...defaultOptions, ...options };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Health check endpoint
  async getHealth(): Promise<HealthResponse> {
    return this.request<HealthResponse>('/health');
  }

  // Get available moods
  async getMoods(): Promise<MoodsResponse> {
    return this.request<MoodsResponse>('/api/test');
  }

  // Get movie recommendations based on mood and filters
  async getRecommendations(filters: {
    mood: string;
    viewingMode?: 'solo' | 'group';
    runtime?: string;
    services?: string[];
    groupSize?: number;
    people?: Array<{
      id: number;
      name: string;
      genres: string[];
    }>;
    dealbreakers?: string | string[];
  }): Promise<any> {
    // Convert dealbreakers string to array if needed
    const processedFilters = {
      ...filters,
      dealbreakers: Array.isArray(filters.dealbreakers) 
        ? filters.dealbreakers 
        : (filters.dealbreakers ? filters.dealbreakers.split(',').filter(d => d.trim()) : [])
    };
    return this.request('/api/recommendations', {
      method: 'POST',
      body: JSON.stringify(processedFilters),
    });
  }

  // Get movie details by ID
  async getMovieDetails(movieId: string): Promise<any> {
    return this.request(`/api/movies/${movieId}`);
  }

  // Save movie to watchlist
  async saveToWatchlist(movieId: string): Promise<any> {
    return this.request(`/api/watchlist`, {
      method: 'POST',
      body: JSON.stringify({ movieId }),
    });
  }

  // Get user's watchlist
  async getWatchlist(): Promise<any> {
    return this.request('/api/watchlist');
  }

  // Get surprise movie
  async getSurpriseMovie(filters: {
    viewingMode?: string;
    runtime?: string;
    services?: string[];
    groupSize?: number;
    people?: Array<{ id: number; name: string; genres: string[] }>;
    dealbreakers?: string | string[];
  }): Promise<any> {
    // Convert dealbreakers string to array if needed
    const processedFilters = {
      ...filters,
      dealbreakers: Array.isArray(filters.dealbreakers) 
        ? filters.dealbreakers 
        : (filters.dealbreakers ? filters.dealbreakers.split(',').filter(d => d.trim()) : [])
    };
    return this.request('/api/surprise', {
      method: 'POST',
      body: JSON.stringify(processedFilters),
    });
  }

  // Get random snacks for a mood
  async getSnacks(mood: string, count: number = 3): Promise<any> {
    return this.request(`/api/snacks/${mood}?count=${count}`);
  }
}

// Create and export a singleton instance
export const apiService = new ApiService();

// Export the class for testing or custom instances
export default ApiService;
