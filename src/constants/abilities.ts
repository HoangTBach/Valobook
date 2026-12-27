// Phím mặc định trên PC. Mỗi đặc vụ có một kỹ năng chọn sẵn khi tạo lineup.
// https://playvalorant.com/en-us/agents/  ·  https://wiki.playvalorant.com/en-us/Agents
export type SkillKey = "C" | "Q" | "E" | "X";
type SuggestedAction =
  | "Đứng bắn"
  | "Đứng ném"
  | "Kích hoạt"
  | "Điều khiển"
  | "Đặt kỹ năng"
  | "Chọn trên bản đồ";
type Kit = Record<SkillKey, [name: string, action: SuggestedAction]> & {
  preferred: SkillKey;
};
const kits = {
  Astra: {
    preferred: "C",
    C: ["Gravity Well", "Chọn trên bản đồ"],
    Q: ["Nova Pulse", "Chọn trên bản đồ"],
    E: ["Nebula / Dissipate", "Chọn trên bản đồ"],
    X: ["Cosmic Divide", "Chọn trên bản đồ"],
  },
  Breach: {
    preferred: "C",
    C: ["Aftershock", "Đứng bắn"],
    Q: ["Flashpoint", "Đứng bắn"],
    E: ["Fault Line", "Đứng bắn"],
    X: ["Rolling Thunder", "Kích hoạt"],
  },
  Brimstone: {
    preferred: "Q",
    C: ["Stim Beacon", "Đứng ném"],
    Q: ["Incendiary", "Đứng bắn"],
    E: ["Sky Smoke", "Chọn trên bản đồ"],
    X: ["Orbital Strike", "Chọn trên bản đồ"],
  },
  Chamber: {
    preferred: "C",
    C: ["Trademark", "Đặt kỹ năng"],
    Q: ["Headhunter", "Đứng bắn"],
    E: ["Rendezvous", "Đặt kỹ năng"],
    X: ["Tour De Force", "Đứng bắn"],
  },
  Clove: {
    preferred: "Q",
    C: ["Pick-me-up", "Kích hoạt"],
    Q: ["Meddle", "Đứng ném"],
    E: ["Ruse", "Chọn trên bản đồ"],
    X: ["Not Dead Yet", "Kích hoạt"],
  },
  Cypher: {
    preferred: "Q",
    C: ["Trapwire", "Đặt kỹ năng"],
    Q: ["Cyber Cage", "Đứng ném"],
    E: ["Spycam", "Đặt kỹ năng"],
    X: ["Neural Theft", "Kích hoạt"],
  },
  Deadlock: {
    preferred: "E",
    C: ["Barrier Mesh", "Đứng ném"],
    Q: ["Sonic Sensor", "Đặt kỹ năng"],
    E: ["GravNet", "Đứng ném"],
    X: ["Annihilation", "Kích hoạt"],
  },
  Fade: {
    preferred: "E",
    C: ["Prowler", "Kích hoạt"],
    Q: ["Seize", "Đứng ném"],
    E: ["Haunt", "Đứng ném"],
    X: ["Nightfall", "Kích hoạt"],
  },
  Gekko: {
    preferred: "C",
    C: ["Mosh Pit", "Đứng ném"],
    Q: ["Wingman", "Kích hoạt"],
    E: ["Dizzy", "Đứng ném"],
    X: ["Thrash", "Điều khiển"],
  },
  Harbor: {
    preferred: "C",
    C: ["Storm Surge", "Đứng ném"],
    Q: ["High Tide", "Kích hoạt"],
    E: ["Cove", "Đặt kỹ năng"],
    X: ["Reckoning", "Kích hoạt"],
  },
  Hush: {
    preferred: "E",
    C: ["Flow", "Kích hoạt"],
    Q: ["Flashbulb", "Đứng ném"],
    E: ["Displacement", "Đứng ném"],
    X: ["Suspension", "Kích hoạt"],
  },
  Iso: {
    preferred: "Q",
    C: ["Contingency", "Kích hoạt"],
    Q: ["Undercut", "Đứng ném"],
    E: ["Double Tap", "Kích hoạt"],
    X: ["Kill Contract", "Kích hoạt"],
  },
  Jett: {
    preferred: "C",
    C: ["Cloudburst", "Đứng ném"],
    Q: ["Updraft", "Kích hoạt"],
    E: ["Tailwind", "Kích hoạt"],
    X: ["Blade Storm", "Đứng bắn"],
  },
  "KAY/O": {
    preferred: "E",
    C: ["FRAG/ment", "Đứng ném"],
    Q: ["FLASH/drive", "Đứng ném"],
    E: ["ZERO/point", "Đứng ném"],
    X: ["NULL/cmd", "Kích hoạt"],
  },
  Killjoy: {
    preferred: "C",
    C: ["Nanoswarm", "Đứng ném"],
    Q: ["Alarmbot", "Đặt kỹ năng"],
    E: ["Turret", "Đặt kỹ năng"],
    X: ["Lockdown", "Đặt kỹ năng"],
  },
  Miks: {
    preferred: "C",
    C: ["M-pulse", "Đứng ném"],
    Q: ["Harmonize", "Kích hoạt"],
    E: ["Waveform", "Chọn trên bản đồ"],
    X: ["Bassquake", "Kích hoạt"],
  },
  Neon: {
    preferred: "Q",
    C: ["Fast Lane", "Kích hoạt"],
    Q: ["Relay Bolt", "Đứng bắn"],
    E: ["High Gear", "Kích hoạt"],
    X: ["Overdrive", "Kích hoạt"],
  },
  Omen: {
    preferred: "E",
    C: ["Shrouded Step", "Kích hoạt"],
    Q: ["Paranoia", "Kích hoạt"],
    E: ["Dark Cover", "Đặt kỹ năng"],
    X: ["From the Shadows", "Kích hoạt"],
  },
  Phoenix: {
    preferred: "Q",
    C: ["Blaze", "Kích hoạt"],
    Q: ["Hot Hands", "Đứng ném"],
    E: ["Curveball", "Đứng ném"],
    X: ["Run it Back", "Kích hoạt"],
  },
  Raze: {
    preferred: "E",
    C: ["Boom Bot", "Kích hoạt"],
    Q: ["Blast Pack", "Đứng ném"],
    E: ["Paint Shells", "Đứng ném"],
    X: ["Showstopper", "Đứng bắn"],
  },
  Reyna: {
    preferred: "C",
    C: ["Leer", "Đứng ném"],
    Q: ["Devour", "Kích hoạt"],
    E: ["Dismiss", "Kích hoạt"],
    X: ["Empress", "Kích hoạt"],
  },
  Sage: {
    preferred: "Q",
    C: ["Barrier Orb", "Đặt kỹ năng"],
    Q: ["Slow Orb", "Đứng ném"],
    E: ["Healing Orb", "Kích hoạt"],
    X: ["Resurrection", "Kích hoạt"],
  },
  Skye: {
    preferred: "E",
    C: ["Regrowth", "Kích hoạt"],
    Q: ["Trailblazer", "Điều khiển"],
    E: ["Guiding Light", "Điều khiển"],
    X: ["Seekers", "Kích hoạt"],
  },
  Sova: {
    preferred: "E",
    C: ["Owl Drone", "Điều khiển"],
    Q: ["Shock Bolt", "Đứng bắn"],
    E: ["Recon Bolt", "Đứng bắn"],
    X: ["Hunter's Fury", "Đứng bắn"],
  },
  Tejo: {
    preferred: "Q",
    C: ["Stealth Drone", "Điều khiển"],
    Q: ["Special Delivery", "Đứng bắn"],
    E: ["Guided Salvo", "Chọn trên bản đồ"],
    X: ["Armageddon", "Chọn trên bản đồ"],
  },
  Veto: {
    preferred: "Q",
    C: ["Crosscut", "Kích hoạt"],
    Q: ["Chokehold", "Đứng ném"],
    E: ["Interceptor", "Đặt kỹ năng"],
    X: ["Evolution", "Kích hoạt"],
  },
  Viper: {
    preferred: "C",
    C: ["Snake Bite", "Đứng ném"],
    Q: ["Poison Cloud", "Đứng ném"],
    E: ["Toxic Screen", "Kích hoạt"],
    X: ["Viper's Pit", "Kích hoạt"],
  },
  Vyse: {
    preferred: "C",
    C: ["Razorvine", "Đứng ném"],
    Q: ["Shear", "Đặt kỹ năng"],
    E: ["Arc Rose", "Đặt kỹ năng"],
    X: ["Steel Garden", "Kích hoạt"],
  },
  Waylay: {
    preferred: "C",
    C: ["Saturate", "Đứng ném"],
    Q: ["Lightspeed", "Kích hoạt"],
    E: ["Refract", "Kích hoạt"],
    X: ["Convergent Paths", "Kích hoạt"],
  },
  Yoru: {
    preferred: "Q",
    C: ["Fakeout", "Kích hoạt"],
    Q: ["Blindside", "Đứng ném"],
    E: ["Gatecrash", "Kích hoạt"],
    X: ["Dimensional Drift", "Kích hoạt"],
  },
} satisfies Record<string, Kit>;

const keys = ["C", "Q", "E", "X"] as const;
export const agents = Object.entries(kits).map(([agent, kit]) => {
  const agentSlug = agent.toLowerCase().replace("/", "");
  const skills = keys.map((key) => ({
    agent,
    agentSlug,
    key,
    skill: kit[key][0],
    suggestedAction: kit[key][1],
  }));
  return {
    agent,
    agentSlug,
    skills,
    initial: skills.find((s) => s.key === kit.preferred)!,
  };
});
