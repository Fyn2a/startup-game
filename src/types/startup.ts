export type CityId = 'silicon_valley' | 'riyadh';
export type StartupStage =
  | 'Garage/Bootstrapped' | 'Seed' | 'Series A' | 'Series B'
  // For the real organizations in Riyadh
  | 'Early Stage' | 'Growth' | 'National Anchor' | 'Foundation';
export type ZoneId =
  | 'coffee_patio' | 'garage_coworking' | 'sand_hill' | 'bay_streets'
  | 'olaya_cafe' | 'kacst_garage' | 'kafd_strip' | 'king_fahd_metro';
export type AvatarGender = 'male' | 'female';
export type Facing = 'down' | 'up' | 'left' | 'right';

export interface StarterQA {
  question: string;
  offlineAnswer: string;
}

export interface OfflineTopicRule {
  keywords: string[];
  response: string;
}

export interface FounderProfile {
  name: string;
  role: string;
  /** Visual preset key for the procedural sprite generator. */
  spriteVariant: string;
  tileX: number;
  tileY: number;
  facing: Facing;
}

export interface StartupProfile {
  /** Not in the JSON: set by the loader, from the file the entry is in. */
  cityId: CityId;
  id: string;
  companyName: string;
  oneLinePitch: string;
  industry: string;
  /** Human-readable location in either city, e.g. "Startup Garage". */
  valleySpot: string;
  zoneId: ZoneId;
  stage: StartupStage;
  teamSize: string;
  keyProblem: string;
  founder: FounderProfile;
  greeting: string;
  systemPrompt: string;
  starterQuestions: StarterQA[];
  offlineTopics: OfflineTopicRule[];
  offlineFallback: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}
