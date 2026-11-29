import { env } from '../../lib/env';
import type { AiProvider } from '../../types/ai';
import { gatewayAiProvider } from './gatewayProvider';
import { mockAiProvider } from './mockProvider';

export function getAiProvider(preferLive = false): AiProvider {
  if (preferLive || !env.VITE_USE_MOCK_AI) {
    return gatewayAiProvider;
  }
  return mockAiProvider;
}
