export type StartupStage = 'Garage/Bootstrapped' | 'Seed' | 'Series A' | 'Series B';
export type ZoneId = 'coffee_patio' | 'garage_coworking' | 'sand_hill' | 'bay_streets';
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
  id: string;
  companyName: string;
  oneLinePitch: string;
  industry: string;
  /** Human-readable location, e.g. "Startup Garage". */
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
