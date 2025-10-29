import { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Clock, Clock3, Clock8, Clock12, Plus, Minus, Droplets, Sparkles, Rocket, Smile, Ghost, Brain } from "lucide-react";
import { cn } from "@/lib/utils";

const MOOD_CONFIG = {
  cry: { icon: Droplets, label: "Make You Cry", color: "mood-cry" },
  inspire: { icon: Sparkles, label: "Inspire You", color: "mood-inspire" },
  escape: { icon: Rocket, label: "Help You Escape", color: "mood-escape" },
  laugh: { icon: Smile, label: "Make You Laugh", color: "mood-laugh" },
  scare: { icon: Ghost, label: "Scare You", color: "mood-scare" },
  think: { icon: Brain, label: "Make You Think", color: "mood-think" },
};

const RUNTIME_OPTIONS = [
  { id: "any", label: "Any Length", subtitle: "", icon: Clock },
  { id: "quick", label: "Quick Watch", subtitle: "60-90 min", icon: Clock3 },
  { id: "standard", label: "Standard Movie", subtitle: "90-120 min", icon: Clock8 },
  { id: "epic", label: "Epic Experience", subtitle: "2+ hours", icon: Clock12 },
];

const STREAMING_SERVICES = [
  { id: "netflix", name: "Netflix" },
  { id: "hulu", name: "Hulu" },
  { id: "disney", name: "Disney+" },
  { id: "prime", name: "Prime Video" },
  { id: "hbo", name: "HBO Max" },
  { id: "apple", name: "Apple TV+" },
  { id: "paramount", name: "Paramount+" },
  { id: "peacock", name: "Peacock" },
];

const GENRES = [
  "Action",
  "Comedy",
  "Drama",
  "Horror",
  "Sci-Fi",
  "Romance",
  "Thriller",
  "Fantasy",
  "Animation",
  "Documentary",
];

interface PersonData {
  id: number;
  name: string;
  genres: string[];
}

const Filters = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mood = searchParams.get("mood") || "inspire";
  const moodConfig = MOOD_CONFIG[mood as keyof typeof MOOD_CONFIG] || MOOD_CONFIG.inspire;
  const MoodIcon = moodConfig.icon;

  const [viewingMode, setViewingMode] = useState<"solo" | "group">("solo");
  const [runtime, setRuntime] = useState("any");
  const [selectedServices, setSelectedServices] = useState<string[]>([]);

  // Group watch state
  const [groupSize, setGroupSize] = useState(2);
  const [people, setPeople] = useState<PersonData[]>([
    { id: 1, name: "", genres: [] },
    { id: 2, name: "", genres: [] },
  ]);
  const [dealbreakers, setDealbreakers] = useState("");

  useEffect(() => {
    if (viewingMode === "group") {
      const currentSize = people.length;
      if (groupSize > currentSize) {
        // Add new people
        const newPeople = Array.from({ length: groupSize - currentSize }, (_, i) => ({
          id: currentSize + i + 1,
          name: "",
          genres: [],
        }));
        setPeople([...people, ...newPeople]);
      } else if (groupSize < currentSize) {
        // Remove people
        setPeople(people.slice(0, groupSize));
      }
    }
  }, [groupSize, viewingMode]);

  const handleViewingModeChange = (mode: "solo" | "group") => {
    setViewingMode(mode);
    if (mode === "solo") {
      // Reset group state when switching to solo
      setGroupSize(2);
      setPeople([
        { id: 1, name: "", genres: [] },
        { id: 2, name: "", genres: [] },
      ]);
      setDealbreakers("");
    }
  };

  const incrementGroupSize = () => {
    if (groupSize < 8) setGroupSize(groupSize + 1);
  };

  const decrementGroupSize = () => {
    if (groupSize > 2) setGroupSize(groupSize - 1);
  };

  const updatePersonName = (id: number, name: string) => {
    setPeople(people.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const toggleGenre = (personId: number, genre: string) => {
    setPeople(
      people.map((p) =>
        p.id === personId
          ? {
              ...p,
              genres: p.genres.includes(genre)
                ? p.genres.filter((g) => g !== genre)
                : [...p.genres, genre],
            }
          : p
      )
    );
  };

  const handleServiceToggle = (serviceId: string) => {
    setSelectedServices((prev) =>
      prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId]
    );
  };

  const handleSelectAll = () => {
    setSelectedServices(STREAMING_SERVICES.map((s) => s.id));
  };

  const handleClearAll = () => {
    setSelectedServices([]);
  };

  const handleFindMovies = () => {
    const filterData = {
      mood,
      viewingMode,
      runtime,
      services: selectedServices,
      ...(viewingMode === "group" && {
        groupSize,
        people,
        dealbreakers,
      }),
    };

    console.log("Filters selected:", filterData);
    
    // Build URL with all filter parameters
    const params = new URLSearchParams({
      mood,
      mode: viewingMode,
      runtime,
      services: selectedServices.join(','),
      ...(viewingMode === "group" && {
        groupSize: groupSize.toString(),
        people: JSON.stringify(people),
        dealbreakers,
      }),
    });
    
    navigate(`/recommendations?${params.toString()}`);
  };


  return (
    <div className="min-h-screen px-4 py-8">
      <div className="max-w-3xl mx-auto">
        {/* Back Button & Progress */}
        <div className="flex items-center justify-between mb-8">
          <Link
            to="/"
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="text-sm">Back to moods</span>
          </Link>
          <span className="text-sm text-muted-foreground">Step 1 of 2</span>
        </div>

        {/* Header */}
        <div className="text-center mb-12 space-y-3">
          <div className="flex items-center justify-center gap-3">
            <MoodIcon className={cn("w-8 h-8", `text-${moodConfig.color}`)} strokeWidth={1.5} />
            <h1 className="text-3xl md:text-4xl font-bold">
              Let's find something to {moodConfig.label}
            </h1>
          </div>
          <p className="text-lg text-muted-foreground">Just a few quick questions...</p>
        </div>

        {/* Viewing Mode Section */}
        <div className="bg-card rounded-xl p-6 mb-6 border border-border">
          <label className="block text-lg font-semibold mb-4">Who's watching?</label>
          <div className="relative inline-flex w-full max-w-md mx-auto bg-secondary/50 rounded-lg p-1">
            <div
              className={cn(
                "absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-md transition-all duration-300",
                viewingMode === "solo" ? "left-1" : "left-[calc(50%+3px)]"
              )}
              style={{
                backgroundColor: `hsl(var(--${moodConfig.color}) / 0.2)`,
                boxShadow: `0 0 20px hsl(var(--${moodConfig.color}) / 0.3)`,
              }}
            />
            <button
              onClick={() => handleViewingModeChange("solo")}
              className={cn(
                "relative z-10 flex-1 py-3 px-6 text-center font-medium rounded-md transition-colors",
                viewingMode === "solo" ? "text-foreground" : "text-muted-foreground"
              )}
            >
              Just Me
            </button>
            <button
              onClick={() => handleViewingModeChange("group")}
              className={cn(
                "relative z-10 flex-1 py-3 px-6 text-center font-medium rounded-md transition-colors",
                viewingMode === "group" ? "text-foreground" : "text-muted-foreground"
              )}
            >
              Group Watch
            </button>
          </div>
        </div>

        {/* Group Details Section - Conditionally Rendered */}
        {viewingMode === "group" && (
          <div className="space-y-6 mb-6 animate-fade-in">
            {/* Group Size Selector */}
            <div className="bg-card rounded-xl p-6 border border-border">
              <label className="block text-lg font-semibold mb-4 text-center">
                How many people?
              </label>
              <div className="flex items-center justify-center gap-6">
                <button
                  onClick={decrementGroupSize}
                  disabled={groupSize <= 2}
                  className={cn(
                    "w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-200",
                    "hover:scale-105 active:scale-95",
                    groupSize <= 2
                      ? "border-border opacity-40 cursor-not-allowed"
                      : "border-current hover:shadow-[0_0_20px_rgba(var(--mood-inspire),0.3)]"
                  )}
                  style={
                    groupSize > 2
                      ? {
                          borderColor: `hsl(var(--${moodConfig.color}))`,
                        }
                      : undefined
                  }
                >
                  <Minus className="w-6 h-6" strokeWidth={2} />
                </button>

                <div className="text-5xl font-bold tabular-nums w-16 text-center">{groupSize}</div>

                <button
                  onClick={incrementGroupSize}
                  disabled={groupSize >= 8}
                  className={cn(
                    "w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all duration-200",
                    "hover:scale-105 active:scale-95",
                    groupSize >= 8
                      ? "border-border opacity-40 cursor-not-allowed"
                      : "border-current hover:shadow-[0_0_20px_rgba(var(--mood-inspire),0.3)]"
                  )}
                  style={
                    groupSize < 8
                      ? {
                          borderColor: `hsl(var(--${moodConfig.color}))`,
                        }
                      : undefined
                  }
                >
                  <Plus className="w-6 h-6" strokeWidth={2} />
                </button>
              </div>
            </div>

            {/* People Cards */}
            <div className="space-y-3">
              {people.map((person) => (
                <div
                  key={person.id}
                  className="bg-card rounded-xl p-4 border border-border"
                >
                  {/* Person Badge */}
                  <div
                    className="inline-block px-2 py-1 rounded-full text-xs font-semibold mb-3"
                    style={{
                      backgroundColor: `hsl(var(--${moodConfig.color}) / 0.2)`,
                      color: `hsl(var(--${moodConfig.color}))`,
                    }}
                  >
                    Person {person.id}
                  </div>

                  {/* Name Input */}
                  <div className="mb-3">
                    <Input
                      type="text"
                      placeholder="Name (optional)"
                      value={person.name}
                      onChange={(e) => updatePersonName(person.id, e.target.value)}
                      className="bg-secondary/30 border-border text-sm h-9"
                    />
                  </div>

                  {/* Genre Pills */}
                  <div className="flex flex-wrap gap-2">
                    {GENRES.map((genre) => {
                      const isSelected = person.genres.includes(genre);
                      return (
                        <button
                          key={genre}
                          onClick={() => toggleGenre(person.id, genre)}
                          className={cn(
                            "px-3 py-1 rounded-full text-xs font-medium transition-all duration-200",
                            "hover:scale-105 active:scale-95",
                            isSelected
                              ? "text-white"
                              : "bg-secondary/50 border border-border text-foreground hover:border-muted-foreground"
                          )}
                          style={
                            isSelected
                              ? {
                                  backgroundColor: `hsl(var(--${moodConfig.color}))`,
                                }
                              : undefined
                          }
                        >
                          {genre}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Dealbreakers */}
            <div className="bg-card rounded-xl p-4 border border-border">
              <label className="block text-base font-semibold mb-2">
                Anything to avoid? 🚫
              </label>
              <Textarea
                placeholder="e.g., no horror, no sad endings..."
                value={dealbreakers}
                onChange={(e) => setDealbreakers(e.target.value.slice(0, 200))}
                className="bg-secondary/30 border-border resize-none text-sm"
                rows={2}
              />
              <div className="text-right text-xs text-muted-foreground mt-1">
                {dealbreakers.length}/200
              </div>
            </div>
          </div>
        )}

        {/* Runtime Section */}
        <div className="bg-card rounded-xl p-6 mb-6 border border-border">
          <label className="block text-lg font-semibold mb-4">How much time do you have?</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {RUNTIME_OPTIONS.map((option) => {
              const Icon = option.icon;
              const isSelected = runtime === option.id;
              return (
                <button
                  key={option.id}
                  onClick={() => setRuntime(option.id)}
                  className={cn(
                    "flex items-center gap-3 p-4 rounded-lg border-2 transition-all duration-200",
                    "hover:scale-[1.02] active:scale-[0.98]",
                    isSelected
                      ? "border-current shadow-[0_0_20px_rgba(var(--${moodConfig.color}),0.3)]"
                      : "border-border bg-secondary/30"
                  )}
                  style={
                    isSelected
                      ? {
                          borderColor: `hsl(var(--${moodConfig.color}))`,
                          boxShadow: `0 0 20px hsl(var(--${moodConfig.color}) / 0.3)`,
                        }
                      : undefined
                  }
                >
                  <Icon className="w-5 h-5" strokeWidth={1.5} />
                  <div className="text-left flex-1">
                    <div className="font-semibold">{option.label}</div>
                    {option.subtitle && (
                      <div className="text-sm text-muted-foreground">{option.subtitle}</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Streaming Services Section */}
        <div className="bg-card rounded-xl p-6 mb-8 border border-border">
          <label className="block text-lg font-semibold mb-4">Where can you watch?</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            {STREAMING_SERVICES.map((service) => {
              const isSelected = selectedServices.includes(service.id);
              return (
                <button
                  key={service.id}
                  onClick={() => handleServiceToggle(service.id)}
                  className={cn(
                    "relative h-20 rounded-lg border-2 transition-all duration-200 flex items-center justify-center",
                    "hover:scale-[1.02] active:scale-[0.98]",
                    isSelected
                      ? "border-current shadow-[0_0_20px_rgba(var(--${moodConfig.color}),0.3)]"
                      : "border-border bg-secondary/30"
                  )}
                  style={
                    isSelected
                      ? {
                          borderColor: `hsl(var(--${moodConfig.color}))`,
                          boxShadow: `0 0 20px hsl(var(--${moodConfig.color}) / 0.3)`,
                        }
                      : undefined
                  }
                >
                  {isSelected && (
                    <div
                      className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold"
                      style={{
                        backgroundColor: `hsl(var(--${moodConfig.color}))`,
                        color: "white",
                      }}
                    >
                      ✓
                    </div>
                  )}
                  <span className="font-medium text-sm px-2 text-center">{service.name}</span>
                </button>
              );
            })}
          </div>
          <div className="flex gap-4 justify-center text-sm">
            <button
              onClick={handleSelectAll}
              className="text-muted-foreground hover:text-foreground transition-colors underline"
            >
              Select All
            </button>
            <button
              onClick={handleClearAll}
              className="text-muted-foreground hover:text-foreground transition-colors underline"
            >
              Clear All
            </button>
          </div>
        </div>

        {/* Find Movies Button */}
        <div className="flex justify-center">
          <Button
            onClick={handleFindMovies}
            size="lg"
            className="w-full md:w-auto md:min-w-[400px] text-lg py-7 font-bold transition-all duration-300"
            style={{
              backgroundColor: `hsl(var(--${moodConfig.color}))`,
              color: "white",
            }}
          >
            Find My Perfect Movie
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Filters;
