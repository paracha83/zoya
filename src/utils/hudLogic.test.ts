import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractDirectories,
  formatBytes,
  isWithinQuietHours,
  orderGroupCharacters,
  parseEmotionTaggedReply,
  shouldPlayNotificationChime,
  transitionVoiceState,
  validateLanguageMix,
} from './hudLogic';
import type { Character } from '../types/db';

const makeChar = (id: string, name: string): Character => ({
  id,
  user_id: 'owner-1',
  name,
  description: null,
  personality_prompt: null,
  speaking_style: { tone: 'warm', pace: 'medium', formality: 'casual' },
  language_mix: { hindi: 30, urdu: 40, english: 30 },
  voice_id: null,
  voice_settings: {
    pitch: 0,
    speed: 1,
    stability: 0.72,
    emotions: {
      CALM: 70,
      HAPPY: 40,
      SAD: 10,
      ANGRY: 0,
      EXCITED: 35,
      WHISPER: 15,
      ROMANTIC: 10,
      SERIOUS: 25,
    },
  },
  default_emotion: 'CALM',
  greeting: null,
  hologram_style: 'cyan-bust',
  avatar_path: null,
  is_favorite: false,
  is_default: false,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
});

test('validateLanguageMix accepts exact 100% and rejects invalid totals', () => {
  assert.deepEqual(validateLanguageMix({ hindi: 30, urdu: 40, english: 30 }), {
    valid: true,
    total: 100,
    error: null,
  });
  const bad = validateLanguageMix({ hindi: 50, urdu: 40, english: 20 });
  assert.equal(bad.valid, false);
  assert.equal(bad.total, 110);
  const neg = validateLanguageMix({ hindi: -10, urdu: 60, english: 50 });
  assert.equal(neg.valid, false);
});

test('parseEmotionTaggedReply extracts valid tags and falls back safely', () => {
  assert.deepEqual(parseEmotionTaggedReply('[EMOTION:HAPPY] Aaj mausam bahut accha hai!'), {
    text: 'Aaj mausam bahut accha hai!',
    emotion: 'HAPPY',
  });
  assert.deepEqual(parseEmotionTaggedReply('[EMOTION:UNKNOWN] Hello', 'SERIOUS'), {
    text: 'Hello',
    emotion: 'SERIOUS',
  });
  assert.deepEqual(parseEmotionTaggedReply('Plain reply', 'CALM'), {
    text: 'Plain reply',
    emotion: 'CALM',
  });
});

test('transitionVoiceState handles full loop, barge-in, and TERMINATE', () => {
  let state = transitionVoiceState('IDLE', { type: 'START_LISTENING' });
  assert.equal(state, 'LISTENING');
  state = transitionVoiceState(state, { type: 'FINISH_LISTENING' });
  assert.equal(state, 'THINKING');
  state = transitionVoiceState(state, { type: 'START_SPEAKING' });
  assert.equal(state, 'SPEAKING');
  state = transitionVoiceState(state, { type: 'BARGE_IN' });
  assert.equal(state, 'LISTENING');
  state = transitionVoiceState(state, { type: 'TERMINATE' });
  assert.equal(state, 'IDLE');
});

test('orderGroupCharacters respects mute list and round-robin rotation', () => {
  const chars = [makeChar('1', 'Aiza'), makeChar('2', 'Kabir'), makeChar('3', 'Zara')];
  const rotated = orderGroupCharacters(chars, 'round-robin', ['2'], 1);
  assert.deepEqual(
    rotated.map((c) => c.name),
    ['Zara', 'Aiza']
  );
  const shuffled = orderGroupCharacters(chars, 'random', [], 0, () => 0.1);
  assert.equal(shuffled.length, 3);
});

test('quiet hours handles overnight spans and live focus muting', () => {
  assert.equal(isWithinQuietHours('23:30', '23:00', '07:00'), true);
  assert.equal(isWithinQuietHours('02:15', '23:00', '07:00'), true);
  assert.equal(isWithinQuietHours('14:00', '23:00', '07:00'), false);

  const settings = {
    quiet_hours_start: '23:00',
    quiet_hours_end: '07:00',
    quiet_mute_live_focus: true,
    alert_volume: 75,
  };
  assert.equal(shouldPlayNotificationChime(settings, false, '10:00'), true);
  assert.equal(shouldPlayNotificationChime(settings, true, '10:00'), false);
  assert.equal(shouldPlayNotificationChime(settings, false, '01:00'), false);
});

test('extractDirectories derives sorted directory tree and formatBytes formats units', () => {
  const dirs = extractDirectories([
    { path: 'index.html' },
    { path: 'src/styles/main.css' },
    { path: 'src/app.js' },
  ]);
  assert.deepEqual(dirs, ['/', '/src', '/src/styles']);
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(2048), '2.0 KB');
});
