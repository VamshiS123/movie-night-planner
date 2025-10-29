import { Button } from "@/components/ui/button";
import MoodCard from "@/components/MoodCard";
import { Sparkles, Droplets, Rocket, Smile, Ghost, Brain } from "lucide-react";
import { useNavigate } from "react-router-dom";

const Index = () => {
  const navigate = useNavigate();
  const moods = [
    { icon: Droplets, title: "Make Me Cry", type: "cry" as const },
    { icon: Sparkles, title: "Inspire Me", type: "inspire" as const },
    { icon: Rocket, title: "Help Me Escape", type: "escape" as const },
    { icon: Smile, title: "Make Me Laugh", type: "laugh" as const },
    { icon: Ghost, title: "Scare Me", type: "scare" as const },
    { icon: Brain, title: "Make Me Think", type: "think" as const },
  ];

  const handleMoodClick = (moodType: string) => {
    console.log(`Selected mood: ${moodType}`);
    navigate(`/filters?mood=${moodType}`);
  };

  const handleSurpriseMe = () => {
    console.log("Surprise me clicked!");
    // Navigate to recommendations with surprise parameter
    navigate('/recommendations?surprise=true&mode=solo&runtime=any&services=');
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-16">
        {/* Hero Section */}
        <div className="text-center mb-16 space-y-4 max-w-3xl">
          <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight">
            What are you in the{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent animate-pulse-glow">
              mood
            </span>{" "}
            for tonight?
          </h1>
          <p className="text-xl md:text-2xl text-muted-foreground font-light">
            Find the perfect movie for your vibe
          </p>
        </div>

        {/* Mood Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12 justify-items-center">
          {moods.map((mood) => (
            <MoodCard
              key={mood.type}
              icon={mood.icon}
              title={mood.title}
              moodType={mood.type}
              onClick={() => handleMoodClick(mood.type)}
            />
          ))}
        </div>

        {/* Surprise Button */}
        <Button
          variant="surprise"
          size="lg"
          onClick={handleSurpriseMe}
          className="text-lg px-12 py-7 font-bold animate-pulse-glow"
        >
          <Sparkles className="mr-2 h-5 w-5" />
          Surprise Me!
        </Button>
      </main>
    </div>
  );
};

export default Index;
