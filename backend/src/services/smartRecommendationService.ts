import Anthropic from '@anthropic-ai/sdk';
import { tmdbService, TMDBMovie } from './tmdbService';

const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY || '',
});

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
  dealbreakers?: string;
}

export interface SmartMovieRecommendation {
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
  reasoning: string;
}

class SmartRecommendationService {
  private movieCache: Map<string, TMDBMovie[]> = new Map();

  // Use Claude to analyze user preferences and generate smart search queries
  private async analyzeUserPreferences(preferences: UserPreferences): Promise<{
    searchQueries: string[];
    genreIds: number[];
    keywords: string[];
    reasoning: string;
  }> {
    try {
      const prompt = `
You are a movie recommendation expert. Analyze the user's preferences and generate smart search strategies for finding the perfect movies.

User Preferences:
- Mood: ${preferences.mood}
- Viewing Mode: ${preferences.viewingMode}
- Runtime: ${preferences.runtime || 'any'}
- Streaming Services: ${preferences.services?.join(', ') || 'any'}
- Group Size: ${preferences.groupSize || 1}
- People Preferences: ${JSON.stringify(preferences.people || [])}
- Dealbreakers: ${preferences.dealbreakers || 'none'}

Please provide:
1. 3-5 specific search queries for TMDB API (be creative and specific)
2. Relevant TMDB genre IDs (numbers only, comma-separated)
3. Key keywords to look for in movie titles/descriptions
4. Your reasoning for these recommendations

Format your response as JSON:
{
  "searchQueries": ["query1", "query2", "query3"],
  "genreIds": [18, 35, 10749],
  "keywords": ["keyword1", "keyword2"],
  "reasoning": "Your detailed reasoning..."
}

Focus on finding movies that truly match the user's emotional needs and viewing preferences.
`;

      const response = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 1000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        const jsonMatch = content.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return JSON.parse(jsonMatch[0]);
        }
      }

      // Fallback if JSON parsing fails
      return {
        searchQueries: [`${preferences.mood} movies`, `emotional ${preferences.mood} films`],
        genreIds: [18, 35], // Drama, Comedy as fallback
        keywords: [preferences.mood],
        reasoning: 'Using fallback search strategy'
      };
    } catch (error) {
      console.error('Error analyzing preferences with Claude:', error);
      return {
        searchQueries: [`${preferences.mood} movies`],
        genreIds: [18],
        keywords: [preferences.mood],
        reasoning: 'Fallback due to Claude API error'
      };
    }
  }

  // Search TMDB using multiple strategies
  private async searchMoviesIntelligently(analysis: {
    searchQueries: string[];
    genreIds: number[];
    keywords: string[];
  }): Promise<TMDBMovie[]> {
    const allMovies: TMDBMovie[] = [];
    const seenIds = new Set<number>();

    try {
      // 1. Search by text queries
      for (const query of analysis.searchQueries) {
        try {
          const searchResults = await tmdbService.searchMovies(query, 1);
          for (const movie of searchResults.results) {
            if (!seenIds.has(movie.id)) {
              allMovies.push(movie);
              seenIds.add(movie.id);
            }
          }
        } catch (error) {
          console.error(`Error searching for "${query}":`, error);
        }
      }

      // 2. Search by genres
      for (const genreId of analysis.genreIds) {
        try {
          const genreResults = await tmdbService.getMoviesByGenre(genreId, 1);
          for (const movie of genreResults.results) {
            if (!seenIds.has(movie.id)) {
              allMovies.push(movie);
              seenIds.add(movie.id);
            }
          }
        } catch (error) {
          console.error(`Error searching genre ${genreId}:`, error);
        }
      }

      // 3. Get popular movies as fallback
      if (allMovies.length < 10) {
        try {
          const popularResults = await tmdbService.getPopularMovies(1);
          for (const movie of popularResults.results) {
            if (!seenIds.has(movie.id)) {
              allMovies.push(movie);
              seenIds.add(movie.id);
            }
          }
        } catch (error) {
          console.error('Error fetching popular movies:', error);
        }
      }

      return allMovies;
    } catch (error) {
      console.error('Error in intelligent search:', error);
      return [];
    }
  }

  // Use Claude to score and rank movies
  private async scoreMoviesWithClaude(
    movies: TMDBMovie[],
    preferences: UserPreferences,
    analysis: { reasoning: string }
  ): Promise<Array<TMDBMovie & { claudeScore: number; claudeReasoning: string }>> {
    try {
      const movieSummaries = movies.slice(0, 20).map(movie => ({
        id: movie.id,
        title: movie.title,
        overview: movie.overview,
        release_date: movie.release_date,
        vote_average: movie.vote_average,
        genre_ids: movie.genre_ids
      }));

      const prompt = `
You are a movie recommendation expert. Score these movies (0-100) based on how well they match the user's preferences.

User Preferences:
- Mood: ${preferences.mood}
- Viewing Mode: ${preferences.viewingMode}
- Runtime: ${preferences.runtime || 'any'}
- Group Preferences: ${JSON.stringify(preferences.people || [])}
- Dealbreakers: ${preferences.dealbreakers || 'none'}

Previous Analysis: ${analysis.reasoning}

Movies to score:
${JSON.stringify(movieSummaries, null, 2)}

For each movie, provide:
1. A score from 0-100 (higher = better match)
2. Brief reasoning for the score

Format as JSON array:
[
  {
    "id": 123,
    "score": 85,
    "reasoning": "Great match because..."
  }
]

Focus on emotional resonance, group appeal, and avoiding dealbreakers.
`;

      const response = await anthropic.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 2000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      });

      const content = response.content[0];
      if (content.type === 'text') {
        const jsonMatch = content.text.match(/\[[\s\S]*\]/);
        if (jsonMatch) {
          const scores = JSON.parse(jsonMatch[0]);
          return movies.map(movie => {
            const score = scores.find((s: any) => s.id === movie.id);
            return {
              ...movie,
              claudeScore: score?.score || 50,
              claudeReasoning: score?.reasoning || 'No specific reasoning provided'
            };
          });
        }
      }

      // Fallback scoring
      return movies.map(movie => ({
        ...movie,
        claudeScore: 50,
        claudeReasoning: 'Fallback scoring applied'
      }));
    } catch (error) {
      console.error('Error scoring movies with Claude:', error);
      return movies.map(movie => ({
        ...movie,
        claudeScore: 50,
        claudeReasoning: 'Error in Claude scoring'
      }));
    }
  }

  // Convert TMDB movie to our format with streaming info
  private async convertToSmartRecommendation(
    movie: TMDBMovie & { claudeScore: number; claudeReasoning: string },
    preferences: UserPreferences
  ): Promise<SmartMovieRecommendation> {
    try {
      // Get detailed movie info
      const details = await tmdbService.getMovieDetails(movie.id);
      
      // Get streaming providers
      const watchProviders = await tmdbService.getWatchProviders(movie.id);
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
        runtime: `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m`,
        rating: Math.round(movie.vote_average * 10) / 10,
        genres: details.genres.map(g => g.name),
        streaming: matchingServices,
        poster: tmdbService.getPosterUrl(movie.poster_path),
        explanation: this.generateExplanation(movie, preferences),
        matchScore: movie.claudeScore / 100,
        reasoning: movie.claudeReasoning
      };
    } catch (error) {
      console.error(`Error converting movie ${movie.id}:`, error);
      return {
        id: movie.id,
        title: movie.title,
        year: new Date(movie.release_date).getFullYear(),
        runtime: 'Unknown',
        rating: Math.round(movie.vote_average * 10) / 10,
        genres: [],
        streaming: [],
        poster: tmdbService.getPosterUrl(movie.poster_path),
        explanation: 'A great movie recommendation for your mood!',
        matchScore: movie.claudeScore / 100,
        reasoning: movie.claudeReasoning
      };
    }
  }

  // Extract streaming services from TMDB watch providers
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

  // Generate personalized explanation
  private generateExplanation(
    movie: TMDBMovie & { claudeScore: number; claudeReasoning: string },
    preferences: UserPreferences
  ): string {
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
  async getSmartRecommendations(preferences: UserPreferences): Promise<{
    movie: SmartMovieRecommendation;
    alternatives: SmartMovieRecommendation[];
    analysis: string;
  }> {
    try {
      console.log('🤖 Starting smart recommendation process...');
      
      // 1. Use Claude to analyze user preferences
      console.log('🧠 Analyzing user preferences with Claude...');
      const analysis = await this.analyzeUserPreferences(preferences);
      console.log('Claude analysis:', analysis.reasoning);

      // 2. Search TMDB intelligently
      console.log('🔍 Searching TMDB with smart queries...');
      const movies = await this.searchMoviesIntelligently(analysis);
      console.log(`Found ${movies.length} movies from TMDB`);

      if (movies.length === 0) {
        throw new Error('No movies found from TMDB');
      }

      // 3. Use Claude to score and rank movies
      console.log('🎯 Scoring movies with Claude...');
      const scoredMovies = await this.scoreMoviesWithClaude(movies, preferences, analysis);
      
      // 4. Sort by Claude score
      scoredMovies.sort((a, b) => b.claudeScore - a.claudeScore);

      // 5. Convert to recommendations
      console.log('✨ Converting to recommendations...');
      const recommendations = await Promise.all(
        scoredMovies.slice(0, 5).map(movie => this.convertToSmartRecommendation(movie, preferences))
      );

      console.log('🎉 Smart recommendations complete!');
      console.log('Top movie:', recommendations[0]?.title, 'Score:', recommendations[0]?.matchScore);

      return {
        movie: recommendations[0],
        alternatives: recommendations.slice(1, 4),
        analysis: analysis.reasoning
      };
    } catch (error) {
      console.error('Error in smart recommendations:', error);
      throw error;
    }
  }
}

export const smartRecommendationService = new SmartRecommendationService();
export default SmartRecommendationService;
