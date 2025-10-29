import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface MoodCardProps {
  icon: LucideIcon;
  title: string;
  moodType: "cry" | "inspire" | "escape" | "laugh" | "scare" | "think";
  onClick?: () => void;
}

const MoodCard = ({ icon: Icon, title, moodType, onClick }: MoodCardProps) => {
  return (
    <div
      onClick={onClick}
      className={cn(
        "mood-card group",
        `mood-card-${moodType}`
      )}
    >
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <Icon className="w-8 h-8 text-foreground group-hover:scale-110 transition-transform duration-300" strokeWidth={1.5} />
        <h3 className="text-sm font-semibold text-foreground text-center leading-tight">
          {title}
        </h3>
      </div>
    </div>
  );
};

export default MoodCard;
