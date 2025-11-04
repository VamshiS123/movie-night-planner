import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Lightbulb, Heart, Droplets, Sparkles, Rocket, Smile, Ghost, Brain } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { apiService } from "@/lib/api";

const MOOD_CONFIG = {
  cry: { icon: Droplets, label: "Make You Cry", color: "mood-cry" },
  inspire: { icon: Sparkles, label: "Inspire You", color: "mood-inspire" },
  escape: { icon: Rocket, label: "Help You Escape", color: "mood-escape" },
  laugh: { icon: Smile, label: "Make You Laugh", color: "mood-laugh" },
  scare: { icon: Ghost, label: "Scare You", color: "mood-scare" },
  think: { icon: Brain, label: "Make You Think", color: "mood-think" },
};

// Mock data removed - all data now comes from API

const MOOD_EXPLANATIONS = {
  cry: "This will make you cry because of its powerful story of hope and friendship. A perfect emotional journey for a solo watch night.",
  inspire: "This will inspire you because it follows an underdog's triumph against all odds. A testament to the human spirit.",
  escape: "This will help you escape with its immersive storytelling and captivating characters that transport you to another world.",
  laugh: "While touching, this film has moments of warm humor that will make you smile through the tears.",
  scare: "This psychological thriller explores the darker sides of confinement and hope, with suspenseful undertones.",
  think: "This will make you think deeply about justice, redemption, and what it means to maintain hope in the darkest times.",
};

// Snacks will now be fetched from the API

const Recommendations = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isSurprise = searchParams.get("surprise") === "true";
  const mood = (searchParams.get("mood") || "inspire") as keyof typeof MOOD_CONFIG;
  const mode = searchParams.get("mode") || "solo";
  const moodConfig = MOOD_CONFIG[mood];

  const [isLoading, setIsLoading] = useState(true);
  const [mainMovie, setMainMovie] = useState<any>(null);
  const [alternatives, setAlternatives] = useState<any[]>([]);
  const [snacks, setSnacks] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchRecommendations = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        // Get filter data from URL params
        const dealbreakersParam = searchParams.get("dealbreakers") || "";
        const baseFilters = {
          viewingMode: mode as 'solo' | 'group',
          runtime: searchParams.get("runtime") || "any",
          services: searchParams.get("services")?.split(',') || [],
          groupSize: parseInt(searchParams.get("groupSize") || "1"),
          people: searchParams.get("people") ? JSON.parse(searchParams.get("people")!) : [],
          dealbreakers: dealbreakersParam ? dealbreakersParam.split(',').filter(d => d.trim()) : []
        };

        // Use surprise API if surprise parameter is present
        console.log('Is surprise:', isSurprise);
        console.log('Base filters:', baseFilters);
        
        const response = isSurprise 
          ? await apiService.getSurpriseMovie(baseFilters)
          : await apiService.getRecommendations({ ...baseFilters, mood });
        
        console.log('Response:', response);
        
        if (response.movie) {
          setMainMovie(response.movie);
        }
        if (response.alternatives) {
          setAlternatives(response.alternatives);
        }

        // Fetch random snacks for the mood
        try {
          const snackResponse = await apiService.getSnacks(mood, 3);
          if (snackResponse.snacks) {
            setSnacks(snackResponse.snacks);
          }
        } catch (snackErr) {
          console.error('Failed to fetch snacks:', snackErr);
          // Don't show error for snacks, just use empty array
          setSnacks([]);
        }
      } catch (err) {
        console.error('Failed to fetch recommendations:', err);
        setError('Failed to load recommendations. Please try again.');
        toast({
          title: "Error",
          description: "Failed to load movie recommendations",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchRecommendations();
  }, [mood, mode, searchParams, toast, isSurprise]);

  const handleWatchNow = () => {
    console.log("Watch now clicked:", mainMovie);
    toast({
      title: "Enjoy the movie! 🎬",
      description: `Get ready to ${moodConfig.label.toLowerCase()}`,
    });
  };

  const handleSaveForLater = async () => {
    try {
      await apiService.saveToWatchlist(mainMovie.id.toString());
      toast({
        title: "Saved! ❤️",
        description: "Added to your watchlist",
      });
    } catch (err) {
      console.error('Failed to save to watchlist:', err);
      toast({
        title: "Error",
        description: "Failed to save to watchlist",
        variant: "destructive"
      });
    }
  };

  const handleTryAnother = async () => {
    try {
      setIsLoading(true);
      const dealbreakersParam = searchParams.get("dealbreakers") || "";
      const filters = {
        mood,
        viewingMode: mode as 'solo' | 'group',
        runtime: searchParams.get("runtime") || "any",
        services: searchParams.get("services")?.split(',') || [],
        groupSize: parseInt(searchParams.get("groupSize") || "1"),
        people: searchParams.get("people") ? JSON.parse(searchParams.get("people")!) : [],
        dealbreakers: dealbreakersParam ? dealbreakersParam.split(',').filter(d => d.trim()) : []
      };

      const response = await apiService.getRecommendations(filters);
      
      if (response.movie) {
        setMainMovie(response.movie);
      }
      if (response.alternatives) {
        setAlternatives(response.alternatives);
      }
      
      toast({
        title: "New recommendations! 🎬",
        description: "Found fresh options for you",
      });
    } catch (err) {
      console.error('Failed to get new recommendations:', err);
      toast({
        title: "Error",
        description: "Failed to get new recommendations",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAlternativeClick = (alt: any) => {
    console.log("Alternative selected:", alt);
    setMainMovie(alt);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div
            className="w-16 h-16 border-4 border-current border-t-transparent rounded-full animate-spin mx-auto"
            style={{ borderColor: `hsl(var(--${moodConfig.color}))` }}
          />
          <p
            className="text-xl font-medium animate-pulse"
            style={{ color: `hsl(var(--${moodConfig.color}))` }}
          >
            Finding your perfect movie...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-xl text-red-500">Error: {error}</p>
          <Button onClick={() => window.location.reload()}>Try Again</Button>
        </div>
      </div>
    );
  }

  if (!mainMovie) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-xl">No movie recommendations found.</p>
          <Button onClick={() => navigate('/')}>Start Over</Button>
        </div>
      </div>
    );
  }

  const explanation = mainMovie?.explanation || MOOD_EXPLANATIONS[mood];

  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Start over</span>
          </button>
          
          {/* Surprise Header */}
          {isSurprise && (
            <div className="mt-4 text-center">
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 text-white font-semibold">
                🎲 Surprise Movie!
              </div>
              <p className="text-muted-foreground mt-2">
                We picked a random mood and found this perfect movie for you!
              </p>
            </div>
          )}
        </div>

        {/* Hero Section */}
        <div className="grid md:grid-cols-[400px_1fr] gap-8 mb-12 animate-fade-in">
          {/* Movie Poster */}
          <div className="relative group mx-auto md:mx-0">
            <div
              className="rounded-xl overflow-hidden shadow-2xl transition-transform duration-300 group-hover:scale-[1.02]"
              style={{
                boxShadow: `0 20px 60px -10px hsl(var(--${moodConfig.color}) / 0.3)`,
              }}
            >
              <img
                src={mainMovie.poster || '/placeholder.svg'}
                alt={mainMovie.title}
                className="w-[300px] md:w-[400px] aspect-[2/3] object-cover rounded-lg"
                onError={(e) => {
                  e.currentTarget.src = '/placeholder.svg';
                }}
              />
            </div>
          </div>

          {/* Movie Details */}
          <div className="space-y-6 flex flex-col justify-center">
            <div className="space-y-3">
              <h1 className="text-4xl md:text-5xl font-bold leading-tight">{mainMovie.title}</h1>
              <div className="flex items-center gap-3 text-muted-foreground">
                <span>{mainMovie.year}</span>
                <span>•</span>
                <span>{mainMovie.runtime}</span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  ⭐ {mainMovie.rating}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {mainMovie.genres?.map((genre: string) => (
                  <span
                    key={genre}
                    className="px-3 py-1 rounded-full text-sm font-medium bg-secondary/50 border border-border"
                  >
                    {genre}
                  </span>
                ))}
              </div>
              {mainMovie.overview && (
                <p className="text-muted-foreground text-sm leading-relaxed max-w-2xl">
                  {mainMovie.overview}
                </p>
              )}
            </div>

            {/* Streaming Services */}
            <div>
              <p className="text-sm text-muted-foreground mb-2">Stream it on:</p>
              <div className="flex flex-wrap gap-3">
                {mainMovie.streaming?.map((service: string) => (
                  <div
                    key={service}
                    className="px-4 py-2 rounded-lg font-medium bg-secondary border border-border"
                  >
                    {service}
                  </div>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <Button
                size="lg"
                onClick={handleWatchNow}
                className="flex-1 text-lg py-6 font-bold"
                style={{
                  backgroundColor: `hsl(var(--${moodConfig.color}))`,
                  color: "white",
                }}
              >
                Let's Watch This!
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={handleSaveForLater}
                className="flex-1 sm:flex-none"
              >
                <Heart className="w-4 h-4 mr-2" />
                Save for Later
              </Button>
            </div>
            <button
              onClick={handleTryAnother}
              className="text-sm text-muted-foreground hover:text-foreground transition-colors underline"
            >
              Not feeling it? Try another
            </button>
          </div>
        </div>

        {/* Why This Movie Card */}
        <div
          className="bg-card rounded-xl p-6 mb-12 border border-border animate-fade-in"
          style={{ animationDelay: "200ms" }}
        >
          <div className="flex gap-3 items-start">
            <Lightbulb
              className="w-6 h-6 flex-shrink-0 mt-1"
              style={{ color: `hsl(var(--${moodConfig.color}))` }}
            />
            <div>
              <h3 className="text-lg font-semibold mb-2">Why this movie?</h3>
              <p className="text-base leading-relaxed text-muted-foreground">{explanation}</p>
            </div>
          </div>
        </div>

        {/* Snack Pairing Section */}
        <div className="mb-12 animate-fade-in" style={{ animationDelay: "400ms" }}>
          <h2 className="text-2xl font-bold mb-6">Perfect Snacks for This Movie 🍿</h2>
          <div className="flex gap-4 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-hide">
            {snacks.map((snack, index) => (
              <div
                key={index}
                className="flex-shrink-0 w-[200px] bg-card rounded-xl p-5 border border-border snap-start hover:scale-105 transition-transform"
              >
                <div className="text-5xl mb-3">{snack.emoji}</div>
                <h4 className="font-bold mb-1">{snack.name}</h4>
                <p className="text-sm italic text-muted-foreground">{snack.reason}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Alternative Recommendations */}
        <div className="mb-12 animate-fade-in" style={{ animationDelay: "600ms" }}>
          <h2 className="text-2xl font-bold mb-6">Not quite right? Try these:</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {alternatives.map((alt) => (
              <button
                key={alt.id}
                onClick={() => handleAlternativeClick(alt)}
                className="bg-card rounded-xl p-4 border border-border hover:scale-[1.02] hover:shadow-lg transition-all text-left group"
              >
                <div className="relative mb-3">
                  <img
                    src={alt.poster || '/placeholder.svg'}
                    alt={alt.title}
                    className="w-full aspect-[2/3] object-cover rounded-lg"
                    onError={(e) => {
                      e.currentTarget.src = '/placeholder.svg';
                    }}
                  />
                  {alt.matchScore && (
                    <div
                      className="absolute top-2 right-2 px-2 py-1 rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: `hsl(var(--${moodConfig.color}))` }}
                    >
                      {Math.round(alt.matchScore * 100)}% match
                    </div>
                  )}
                </div>
                <h3 className="font-bold mb-1 group-hover:text-primary transition-colors">
                  {alt.title}
                </h3>
                <p className="text-sm text-muted-foreground">{alt.year}</p>
                <p className="text-xs text-muted-foreground">⭐ {alt.rating}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Start Over Button */}
        <div className="flex justify-center animate-fade-in" style={{ animationDelay: "800ms" }}>
          <Button variant="ghost" size="lg" onClick={() => navigate("/")}>
            Start Over
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Recommendations;
