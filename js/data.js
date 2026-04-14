/**
 * Demo seed data — merged into localStorage on first run.
 * Passwords are plain for MVP demo only.
 */
window.ROOMIE_SEED = {
  users: [
    {
      id: "u1",
      email: "alex@demo.com",
      password: "demo123",
      name: "Alex Rivera",
      bio: "Designer who keeps shared spaces tidy. Love cooking on weekends.",
      location: { city: "Brooklyn", neighborhood: "Williamsburg" },
      budget: { min: 900, max: 1300 },
      preferences: ["quiet evenings", "no smoking", "pet friendly"],
      avatarHue: 210,
    },
    {
      id: "u2",
      email: "sam@demo.com",
      password: "demo123",
      name: "Sam Okonkwo",
      bio: "Grad student in CS. Night owl, headphones always nearby.",
      location: { city: "Brooklyn", neighborhood: "Bushwick" },
      budget: { min: 800, max: 1150 },
      preferences: ["night owl", "pet friendly", "guests ok"],
      avatarHue: 145,
    },
    {
      id: "u3",
      email: "jordan@demo.com",
      password: "demo123",
      name: "Jordan Lee",
      bio: "Teacher, early riser. Looking for respectful, friendly roommates.",
      location: { city: "Manhattan", neighborhood: "Harlem" },
      budget: { min: 1000, max: 1500 },
      preferences: ["early bird", "no smoking", "quiet evenings"],
      avatarHue: 32,
    },
    {
      id: "u4",
      email: "riley@demo.com",
      password: "demo123",
      name: "Riley Chen",
      bio: "Remote PM. Host small dinners sometimes; keep common areas clean.",
      location: { city: "Brooklyn", neighborhood: "Park Slope" },
      budget: { min: 950, max: 1400 },
      preferences: ["guests ok", "quiet evenings", "early bird"],
      avatarHue: 280,
    },
    {
      id: "u5",
      email: "casey@demo.com",
      password: "demo123",
      name: "Casey Morgan",
      bio: "Artist with a calm cat. Prefer chill house vibes.",
      location: { city: "Queens", neighborhood: "Astoria" },
      budget: { min: 750, max: 1100 },
      preferences: ["pet friendly", "no smoking", "night owl"],
      avatarHue: 12,
    },
  ],
  /** Starter messages: key = sorted user pair id */
  chatSeed: {
    "u1_u2": [
      { from: "u2", text: "Hey! Saw we’re both in Brooklyn — still looking?", at: Date.now() - 86400000 * 2 },
      { from: "u1", text: "Yes! Want to grab coffee this week?", at: Date.now() - 86400000 * 2 + 3600000 },
    ],
  },
};
