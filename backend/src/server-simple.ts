import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

console.log('Environment variables loaded:');
console.log('NODE_ENV:', process.env.NODE_ENV);
console.log('PORT:', process.env.PORT);
console.log('TMDB_API_KEY:', process.env.TMDB_API_KEY ? 'Found' : 'Missing');
console.log('TMDB_ACCESS_TOKEN:', process.env.TMDB_ACCESS_TOKEN ? 'Found' : 'Missing');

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

// Simple recommendations endpoint (fallback)
app.post('/api/recommendations', async (req: Request, res: Response) => {
  try {
    const { mood, viewingMode, runtime, services, groupSize, people, dealbreakers } = req.body;
    
    console.log('Getting recommendations with filters:', { mood, viewingMode, runtime, services });
    
    // For now, return mock data while we fix the TMDB integration
    const mockMovies = {
      cry: [
        {
          id: 1,
          title: "The Shawshank Redemption",
          year: 1994,
          runtime: "2h 22m",
          rating: 9.3,
          genres: ["Drama", "Crime"],
          streaming: ["Netflix", "Hulu"],
          poster: "https://via.placeholder.com/400x600/1a1a2e/a78bfa?text=Shawshank",
          explanation: "This will make you cry because of its powerful story of hope and friendship. A perfect emotional journey for a solo watch night.",
          matchScore: 0.95
        }
      ],
      inspire: [
        {
          id: 2,
          title: "The Pursuit of Happyness",
          year: 2006,
          runtime: "1h 57m",
          rating: 8.0,
          genres: ["Drama", "Biography"],
          streaming: ["Netflix", "Prime Video"],
          poster: "https://via.placeholder.com/400x600/1a1a2e/fbbf24?text=Pursuit",
          explanation: "This will inspire you because it follows an underdog's triumph against all odds. A testament to the human spirit.",
          matchScore: 0.92
        }
      ],
      escape: [
        {
          id: 3,
          title: "The Lord of the Rings: The Fellowship of the Ring",
          year: 2001,
          runtime: "2h 58m",
          rating: 8.8,
          genres: ["Adventure", "Fantasy", "Drama"],
          streaming: ["HBO Max", "Prime Video"],
          poster: "https://via.placeholder.com/400x600/1a1a2e/10b981?text=LOTR",
          explanation: "This will help you escape with its immersive storytelling and captivating characters that transport you to another world.",
          matchScore: 0.88
        }
      ],
      laugh: [
        {
          id: 4,
          title: "The Grand Budapest Hotel",
          year: 2014,
          runtime: "1h 39m",
          rating: 8.1,
          genres: ["Comedy", "Adventure", "Crime"],
          streaming: ["Disney+", "Hulu"],
          poster: "https://via.placeholder.com/400x600/1a1a2e/f59e0b?text=Budapest",
          explanation: "A whimsical and hilarious adventure that will make you laugh with its quirky characters and clever humor.",
          matchScore: 0.90
        }
      ],
      scare: [
        {
          id: 5,
          title: "Hereditary",
          year: 2018,
          runtime: "2h 7m",
          rating: 7.3,
          genres: ["Horror", "Mystery", "Thriller"],
          streaming: ["Hulu", "Prime Video"],
          poster: "https://via.placeholder.com/400x600/1a1a2e/ef4444?text=Hereditary",
          explanation: "This psychological horror will scare you with its atmospheric tension and disturbing imagery.",
          matchScore: 0.85
        }
      ],
      think: [
        {
          id: 6,
          title: "Inception",
          year: 2010,
          runtime: "2h 28m",
          rating: 8.8,
          genres: ["Action", "Sci-Fi", "Thriller"],
          streaming: ["Netflix", "HBO Max"],
          poster: "https://via.placeholder.com/400x600/1a1a2e/8b5cf6?text=Inception",
          explanation: "This will make you think deeply about reality, dreams, and the nature of consciousness.",
          matchScore: 0.93
        }
      ]
    };

    const movies = mockMovies[mood as keyof typeof mockMovies] || mockMovies.inspire;
    const selectedMovie = movies[0];
    const alternatives = movies.slice(1, 3);

    res.json({
      movie: selectedMovie,
      alternatives: alternatives,
      filters: {
        mood,
        viewingMode,
        runtime,
        services,
        groupSize,
        people,
        dealbreakers
      }
    });
  } catch (error) {
    console.error('Error getting recommendations:', error);
    res.status(500).json({
      error: 'Failed to get movie recommendations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Get movie details
app.get('/api/movies/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  res.json({
    id: parseInt(id),
    title: "Movie Details",
    description: "Detailed movie information would go here",
    cast: ["Actor 1", "Actor 2", "Actor 3"],
    director: "Director Name",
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

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
  console.log(`✅ Environment: ${process.env.NODE_ENV || 'development'}`);
});
