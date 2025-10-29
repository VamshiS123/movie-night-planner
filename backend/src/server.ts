import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { enhancedRecommendationService } from './services/enhancedRecommendationService';
import { snackService } from './services/snackService';

dotenv.config();

console.log('Environment variables loaded:');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', process.env.PORT);
console.log('TMDB_API_KEY:', process.env.TMDB_API_KEY ? 'Found' : 'Missing');
console.log('TMDB_ACCESS_TOKEN:', process.env.TMDB_ACCESS_TOKEN ? 'Found' : 'Missing');
console.log('CLAUDE_API_KEY:', process.env.CLAUDE_API_KEY ? 'Found' : 'Missing');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:8080'], // Your Vite frontend URLs
  credentials: true
}));
app.use(express.json());

// Health check endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    message: 'Mood Magic Hub API is running',
    timestamp: new Date().toISOString() 
  });
});

// Test endpoint
app.get('/api/test', (req: Request, res: Response) => {
  res.json({ 
    message: 'API is working!',
    data: {
      moods: ['cry', 'inspire', 'escape', 'laugh', 'scare', 'think']
    }
  });
});

// Get available moods
app.get('/api/moods', (req: Request, res: Response) => {
  res.json({ 
    moods: ['cry', 'inspire', 'escape', 'laugh', 'scare', 'think']
  });
});

// Get enhanced movie recommendations using advanced TMDB search
app.post('/api/recommendations', async (req: Request, res: Response) => {
  try {
    const { mood, viewingMode, runtime, services, groupSize, people, dealbreakers } = req.body;
    
    const preferences = {
      mood,
      viewingMode,
      runtime,
      services,
      groupSize,
      people,
      dealbreakers
    };

    console.log('🎬 Getting enhanced recommendations with preferences:', preferences);
    
    const recommendations = await enhancedRecommendationService.getEnhancedRecommendations(preferences);
    
    res.json({
      movie: recommendations.movie,
      alternatives: recommendations.alternatives,
      searchInfo: recommendations.searchInfo,
      filters: preferences
    });
  } catch (error) {
    console.error('Error getting enhanced recommendations:', error);
    res.status(500).json({
      error: 'Failed to get enhanced movie recommendations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get movie details
app.get('/api/movies/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  // Mock movie details
  res.json({
    id: parseInt(id),
    title: "Movie Details",
    description: "Detailed movie information would go here",
    cast: ["Actor 1", "Actor 2", "Actor 3"],
    director: "Director Name",
    // ... other details
  });
});

// Save to watchlist
app.post('/api/watchlist', (req: Request, res: Response) => {
  const { movieId } = req.body;
  res.json({
    success: true,
    message: "Movie saved to watchlist",
    movieId
  });
});

// Get watchlist
app.get('/api/watchlist', (req: Request, res: Response) => {
  res.json({
    movies: [
      { id: 1, title: "The Shawshank Redemption", addedAt: "2024-01-01" },
      { id: 2, title: "The Green Mile", addedAt: "2024-01-02" }
    ]
  });
});

// Get surprise movie (random movie from any mood)
app.post('/api/surprise', async (req: Request, res: Response) => {
  try {
    const { viewingMode, runtime, services, groupSize, people, dealbreakers } = req.body;
    
    // Get a random mood
    const moods = ['cry', 'inspire', 'escape', 'laugh', 'scare', 'think'];
    const randomMood = moods[Math.floor(Math.random() * moods.length)];
    
    const preferences = {
      mood: randomMood,
      viewingMode,
      runtime,
      services,
      groupSize,
      people,
      dealbreakers
    };

    console.log('🎲 Getting surprise movie with mood:', randomMood);
    
    const recommendations = await enhancedRecommendationService.getEnhancedRecommendations(preferences);
    
    res.json({
      movie: recommendations.movie,
      alternatives: recommendations.alternatives,
      searchInfo: `Surprise! Found a ${randomMood} movie for you: ${recommendations.movie.title}`,
      surpriseMood: randomMood,
      filters: preferences
    });
  } catch (error) {
    console.error('Error getting surprise movie:', error);
    res.status(500).json({
      error: 'Failed to get surprise movie',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get random snacks for a mood
app.get('/api/snacks/:mood', (req: Request, res: Response) => {
  try {
    const { mood } = req.params;
    const count = parseInt(req.query.count as string) || 3;
    
    console.log(`🍿 Getting ${count} random snacks for mood: ${mood}`);
    
    const snacks = snackService.getRandomSnacks(mood, count);
    
    res.json({
      mood,
      snacks,
      count: snacks.length
    });
  } catch (error) {
    console.error('Error getting snacks:', error);
    res.status(500).json({
      error: 'Failed to get snacks',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
});
