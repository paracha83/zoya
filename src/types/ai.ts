import type { AspectRatio, Character, EmotionTag, SearchSource } from './db';

export type VoiceState = 'IDLE' | 'LISTENING' | 'THINKING' | 'SPEAKING';

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
  characterName?: string;
}

export interface ChatRequest {
  messages: ChatTurnMessage[];
  character: Character;
  language?: string;
  thinkingMode?: boolean;
  onToken?: (chunk: string) => void;
  memories?: string[];
}

export interface ChatResponse {
  text: string;
  emotion: EmotionTag;
  thinkingSummary?: string;
}

export interface SearchResponse {
  summary: string;
  sources: SearchSource[];
}

export interface ImageGenRequest {
  prompt: string;
  stylePreset: string;
  aspectRatio: AspectRatio;
  count?: number;
}

export interface GeneratedVariation {
  id: string;
  prompt: string;
  stylePreset: string;
  aspectRatio: AspectRatio;
  svgPreview: string;
}

export interface AiProvider {
  chat(req: ChatRequest): Promise<ChatResponse>;
  search(query: string, thinkingMode?: boolean): Promise<SearchResponse>;
  generateImages(req: ImageGenRequest): Promise<GeneratedVariation[]>;
  transcribe(audioBlob: Blob): Promise<{ transcript: string; language: string }>;
}
