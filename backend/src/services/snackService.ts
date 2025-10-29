// Movie Snack Bank - 50 Items
const SNACK_BANK = [
  // Classic Theater Snacks
  { name: "Buttered popcorn", category: "Classic Theater", emoji: "🍿" },
  { name: "Caramel popcorn", category: "Classic Theater", emoji: "🍿" },
  { name: "Kettle corn", category: "Classic Theater", emoji: "🍿" },
  { name: "Nachos with cheese", category: "Classic Theater", emoji: "🧀" },
  { name: "Pretzel bites", category: "Classic Theater", emoji: "🥨" },
  { name: "Soft pretzel with mustard", category: "Classic Theater", emoji: "🥨" },
  { name: "Corn dogs", category: "Classic Theater", emoji: "🌭" },
  { name: "Hot dogs", category: "Classic Theater", emoji: "🌭" },
  { name: "Mozzarella sticks", category: "Classic Theater", emoji: "🧀" },
  { name: "French fries", category: "Classic Theater", emoji: "🍟" },

  // Sweet Treats
  { name: "M&M's", category: "Sweet Treats", emoji: "🍫" },
  { name: "Reese's Pieces", category: "Sweet Treats", emoji: "🍫" },
  { name: "Skittles", category: "Sweet Treats", emoji: "🌈" },
  { name: "Sour Patch Kids", category: "Sweet Treats", emoji: "🍬" },
  { name: "Twizzlers", category: "Sweet Treats", emoji: "🍭" },
  { name: "Milk Duds", category: "Sweet Treats", emoji: "🍫" },
  { name: "Junior Mints", category: "Sweet Treats", emoji: "🍫" },
  { name: "Raisinets", category: "Sweet Treats", emoji: "🍇" },
  { name: "Gummy bears", category: "Sweet Treats", emoji: "🐻" },
  { name: "Chocolate-covered pretzels", category: "Sweet Treats", emoji: "🥨" },

  // Chips & Crunchy Stuff
  { name: "Doritos", category: "Chips & Crunchy", emoji: "🥔" },
  { name: "Cheetos", category: "Chips & Crunchy", emoji: "🧀" },
  { name: "Lay's Classic", category: "Chips & Crunchy", emoji: "🥔" },
  { name: "BBQ chips", category: "Chips & Crunchy", emoji: "🥔" },
  { name: "Pringles", category: "Chips & Crunchy", emoji: "🥔" },
  { name: "Bugles", category: "Chips & Crunchy", emoji: "🌽" },
  { name: "Popchips", category: "Chips & Crunchy", emoji: "🥔" },
  { name: "Goldfish crackers", category: "Chips & Crunchy", emoji: "🐠" },
  { name: "Trail mix", category: "Chips & Crunchy", emoji: "🥜" },
  { name: "Chex Mix", category: "Chips & Crunchy", emoji: "🥨" },

  // Desserts & Bakery Snacks
  { name: "Brownies", category: "Desserts & Bakery", emoji: "🍫" },
  { name: "Chocolate chip cookies", category: "Desserts & Bakery", emoji: "🍪" },
  { name: "Oreos", category: "Desserts & Bakery", emoji: "🍪" },
  { name: "Rice Krispies treats", category: "Desserts & Bakery", emoji: "🍪" },
  { name: "Cupcakes", category: "Desserts & Bakery", emoji: "🧁" },
  { name: "Donuts (mini)", category: "Desserts & Bakery", emoji: "🍩" },
  { name: "Cake pops", category: "Desserts & Bakery", emoji: "🧁" },
  { name: "Muffins", category: "Desserts & Bakery", emoji: "🧁" },
  { name: "Chocolate bars (like Snickers)", category: "Desserts & Bakery", emoji: "🍫" },
  { name: "Peanut butter cups", category: "Desserts & Bakery", emoji: "🍫" },

  // Healthy or Lighter Options
  { name: "Apple slices with caramel dip", category: "Healthy Options", emoji: "🍎" },
  { name: "Grapes", category: "Healthy Options", emoji: "🍇" },
  { name: "Strawberries dipped in chocolate", category: "Healthy Options", emoji: "🍓" },
  { name: "Veggie sticks with ranch", category: "Healthy Options", emoji: "🥕" },
  { name: "Cheese cubes", category: "Healthy Options", emoji: "🧀" },
  { name: "Popcorners", category: "Healthy Options", emoji: "🍿" },
  { name: "Granola bars", category: "Healthy Options", emoji: "🍯" },
  { name: "Fruit snacks", category: "Healthy Options", emoji: "🍓" },
  { name: "Yogurt-covered raisins", category: "Healthy Options", emoji: "🍇" },
  { name: "Mixed nuts", category: "Healthy Options", emoji: "🥜" }
];

export interface Snack {
  name: string;
  category: string;
  emoji: string;
  reason: string;
}

class SnackService {
  // Get random snacks for a specific mood
  getRandomSnacks(mood: string, count: number = 3): Snack[] {
    // Mood-specific snack preferences
    const moodPreferences = {
      cry: ['Sweet Treats', 'Desserts & Bakery', 'Classic Theater'],
      inspire: ['Healthy Options', 'Sweet Treats', 'Chips & Crunchy'],
      escape: ['Classic Theater', 'Sweet Treats', 'Chips & Crunchy'],
      laugh: ['Sweet Treats', 'Chips & Crunchy', 'Desserts & Bakery'],
      scare: ['Classic Theater', 'Sweet Treats', 'Chips & Crunchy'],
      think: ['Healthy Options', 'Sweet Treats', 'Chips & Crunchy']
    };

    const preferredCategories = moodPreferences[mood as keyof typeof moodPreferences] || ['Classic Theater', 'Sweet Treats'];
    
    // Filter snacks by preferred categories
    const preferredSnacks = SNACK_BANK.filter(snack => 
      preferredCategories.includes(snack.category)
    );

    // If we don't have enough preferred snacks, add from all categories
    const allSnacks = preferredSnacks.length >= count ? preferredSnacks : SNACK_BANK;

    // Shuffle and select random snacks
    const shuffled = [...allSnacks].sort(() => Math.random() - 0.5);
    const selectedSnacks = shuffled.slice(0, count);

    // Add mood-specific reasons
    return selectedSnacks.map(snack => ({
      ...snack,
      reason: this.getSnackReason(snack, mood)
    }));
  }

  // Generate mood-specific reasons for snacks
  private getSnackReason(snack: any, mood: string): string {
    const reasons = {
      cry: [
        "Comfort food for emotional moments",
        "Sweet treats to lift your spirits",
        "Classic comfort for a good cry",
        "Something to nibble while you weep",
        "Sweet solace for your heart"
      ],
      inspire: [
        "Brain food for motivation",
        "Energy boost for inspiration",
        "Fuel for your dreams",
        "Nourishment for greatness",
        "Power snacks for success"
      ],
      escape: [
        "Perfect for your adventure",
        "Snacks for the journey ahead",
        "Fuel for your escape",
        "Comfort for your fantasy",
        "Treats for your adventure"
      ],
      laugh: [
        "Fun snacks for a good time",
        "Laughter fuel for the evening",
        "Joyful treats for comedy",
        "Happy snacks for giggles",
        "Fun food for your laughs"
      ],
      scare: [
        "Nervous nibbles for scares",
        "Comfort food for frights",
        "Snacks to hide behind",
        "Treats for the brave",
        "Courage food for scares"
      ],
      think: [
        "Brain food for deep thoughts",
        "Intellectual snacks for pondering",
        "Mind fuel for contemplation",
        "Thoughtful treats for reflection",
        "Wisdom snacks for thinking"
      ]
    };

    const moodReasons = reasons[mood as keyof typeof reasons] || reasons.inspire;
    return moodReasons[Math.floor(Math.random() * moodReasons.length)];
  }

  // Get all snacks (for admin/debugging)
  getAllSnacks(): typeof SNACK_BANK {
    return SNACK_BANK;
  }
}

export const snackService = new SnackService();
export default SnackService;
