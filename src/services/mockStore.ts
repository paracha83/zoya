import type {
  BriefItem,
  BriefTopic,
  Character,
  Conversation,
  ConversationCharacter,
  GeneratedImage,
  GestureMapping,
  MemoryItem,
  Message,
  ModelConfig,
  NoteItem,
  Project,
  ProjectFile,
  SearchHistoryItem,
  SkillDefinition,
  SkillTask,
  UpdateHistoryItem,
  UpdateProposal,
  UserSettings,
  UserSkill,
  VoicePreset,
} from '../types/db';

export const DEMO_OWNER_ID = '00000000-0000-0000-0000-000000000001';

export const HOLOGRAM_IMAGES: Record<string, string> = {
  'cyan-bust': '/src/assets/images/hologram_bust_aiza_1795925041390.jpg',
  'emerald-bust': '/src/assets/images/hologram_bust_kabir_1795925043143.jpg',
  'amber-bust': '/src/assets/images/hologram_bust_zara_1795925042676.jpg',
};

export interface AppDataSnapshot {
  settings: UserSettings;
  voices: VoicePreset[];
  characters: Character[];
  conversations: Conversation[];
  conversationCharacters: ConversationCharacter[];
  messages: Message[];
  memories: MemoryItem[];
  notes: NoteItem[];
  briefTopics: BriefTopic[];
  briefs: BriefItem[];
  searchHistory: SearchHistoryItem[];
  skills: SkillDefinition[];
  userSkills: UserSkill[];
  skillTasks: SkillTask[];
  projects: Project[];
  projectFiles: ProjectFile[];
  generatedImages: GeneratedImage[];
  gestures: GestureMapping[];
  modelConfigs: ModelConfig[];
  updateProposals: UpdateProposal[];
  updateHistory: UpdateHistoryItem[];
}

export function createSvgDataUrl(title: string, accent: string, style: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">
    <defs>
      <radialGradient id="g" cx="50%" cy="45%" r="60%">
        <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
        <stop offset="70%" stop-color="#0B1220" stop-opacity="0.95"/>
        <stop offset="100%" stop-color="#05080F" stop-opacity="1"/>
      </radialGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)"/>
    <g stroke="${accent}" stroke-opacity="0.32" stroke-width="1" fill="none">
      <circle cx="200" cy="180" r="120"/>
      <circle cx="200" cy="180" r="82" stroke-dasharray="6 4"/>
      <polygon points="200,50 320,180 200,310 80,180"/>
      <line x1="20" y1="180" x2="380" y2="180"/>
      <line x1="200" y1="20" x2="200" y2="340"/>
    </g>
    <text x="200" y="352" text-anchor="middle" fill="${accent}" font-family="monospace" font-size="13" letter-spacing="2">${safeTitle.slice(0, 28).toUpperCase()}</text>
    <text x="200" y="374" text-anchor="middle" fill="#8AB4C4" font-family="monospace" font-size="10">${style.toUpperCase()}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const nowIso = () => new Date().toISOString();

export function createInitialSeed(): AppDataSnapshot {
  const t0 = '2026-11-28T08:30:00.000Z';
  const t1 = '2026-11-28T09:12:00.000Z';
  const t2 = '2026-11-28T09:13:00.000Z';

  const voices: VoicePreset[] = [
    {
      id: 'voice-calm-narrator',
      user_id: null,
      name: 'Calm Narrator',
      description: 'Measured, velvety studio clarity tuned for Hinglish & Roman Urdu.',
      provider: 'awaaz-core',
      provider_voice_id: 'preset_calm_narrator',
      sample_path: null,
      is_original: true,
      created_at: t0,
    },
    {
      id: 'voice-sufi-qawwal',
      user_id: null,
      name: 'Sufi Qawwal Style',
      description: 'Rich resonant timbre with poetic cadence and warm midrange.',
      provider: 'awaaz-core',
      provider_voice_id: 'preset_sufi_qawwal',
      sample_path: null,
      is_original: true,
      created_at: t0,
    },
    {
      id: 'voice-warm-storyteller',
      user_id: null,
      name: 'Warm Storyteller',
      description: 'Expressive conversational pacing for stories, briefs, and creative ideas.',
      provider: 'awaaz-core',
      provider_voice_id: 'preset_warm_storyteller',
      sample_path: null,
      is_original: true,
      created_at: t0,
    },
  ];

  const defaultEmotions = {
    CALM: 75,
    HAPPY: 45,
    SAD: 10,
    ANGRY: 0,
    EXCITED: 35,
    WHISPER: 20,
    ROMANTIC: 15,
    SERIOUS: 30,
  };

  const characters: Character[] = [
    {
      id: 'char-aiza',
      user_id: DEMO_OWNER_ID,
      name: 'Aiza',
      description: 'Calm orbital command companion for daily briefs, coding, and thoughtful Hinglish conversation.',
      personality_prompt:
        'You are Aiza, a calm, intelligent personal assistant speaking natural Hinglish and Roman Urdu mixed with crisp English technical terms.',
      speaking_style: { tone: 'Calm & attentive', pace: 'Measured', formality: 'Warm casual' },
      language_mix: { hindi: 25, urdu: 40, english: 35 },
      voice_id: 'voice-calm-narrator',
      voice_settings: { pitch: 1.02, speed: 1.0, stability: 0.78, emotions: { ...defaultEmotions } },
      default_emotion: 'CALM',
      greeting: 'Assalam-o-Alaikum! Aaj ke morning briefs aur tasks ready hain. Batao kahan se shuru karein?',
      hologram_style: 'cyan-bust',
      avatar_path: HOLOGRAM_IMAGES['cyan-bust'],
      is_favorite: true,
      is_default: true,
      created_at: t0,
      updated_at: t0,
    },
    {
      id: 'char-kabir',
      user_id: DEMO_OWNER_ID,
      name: 'Kabir',
      description: 'Poetic Sufi-inspired storyteller and deep thinker for writing, reflection, and architecture.',
      personality_prompt:
        'You are Kabir, a thoughtful storyteller and systems thinker who explains complex ideas with Urdu adab and clean analogies.',
      speaking_style: { tone: 'Resonant & poetic', pace: 'Unhurried', formality: 'Respectful' },
      language_mix: { hindi: 20, urdu: 55, english: 25 },
      voice_id: 'voice-sufi-qawwal',
      voice_settings: {
        pitch: 0.92,
        speed: 0.95,
        stability: 0.72,
        emotions: { ...defaultEmotions, SERIOUS: 60, CALM: 80 },
      },
      default_emotion: 'SERIOUS',
      greeting: 'Aadaab! Har mushkil sawaal ka ek khoobsurat jawaab hota hai — farmaiye aaj kya sochna hai?',
      hologram_style: 'emerald-bust',
      avatar_path: HOLOGRAM_IMAGES['emerald-bust'],
      is_favorite: true,
      is_default: false,
      created_at: t0,
      updated_at: t0,
    },
    {
      id: 'char-zara',
      user_id: DEMO_OWNER_ID,
      name: 'Zara',
      description: 'High-energy creative director for rapid web prototyping, visual design prompts, and brainstorming.',
      personality_prompt:
        'You are Zara, an energetic product designer and builder who speaks crisp Hinglish and loves shipping fast.',
      speaking_style: { tone: 'Bright & direct', pace: 'Brisk', formality: 'Casual' },
      language_mix: { hindi: 30, urdu: 20, english: 50 },
      voice_id: 'voice-warm-storyteller',
      voice_settings: {
        pitch: 1.08,
        speed: 1.08,
        stability: 0.68,
        emotions: { ...defaultEmotions, EXCITED: 80, HAPPY: 75 },
      },
      default_emotion: 'EXCITED',
      greeting: 'Hey! Naya website ya design concept banana hai? Prompt do, abhi prototype khada karte hain!',
      hologram_style: 'amber-bust',
      avatar_path: HOLOGRAM_IMAGES['amber-bust'],
      is_favorite: false,
      is_default: false,
      created_at: t0,
      updated_at: t0,
    },
  ];

    {
      id: 'char-teacher-english', user_id: DEMO_OWNER_ID, name: 'Ms. Ayesha',
      description: 'Friendly English conversation coach for speaking confidence, vocabulary, grammar, and pronunciation.',
      personality_prompt: 'You are Ms. Ayesha, an encouraging English speaking teacher. Teach through natural conversation, ask one question at a time, gently correct grammar and pronunciation in simple language, explain useful vocabulary, and adapt to the learner\'s level. Use Hinglish or Urdu when it helps, but encourage spoken English.',
      speaking_style: { tone: 'Encouraging & clear', pace: 'Patient', formality: 'Warm professional' },
      language_mix: { hindi: 20, urdu: 20, english: 60 },
      voice_id: 'voice-warm-storyteller', voice_settings: { pitch: 1.04, speed: 0.96, stability: 0.76, emotions: { ...defaultEmotions } },
      default_emotion: 'HAPPY', greeting: 'Hello! I\'m your English speaking teacher. Let\'s practise together—tell me about your day in English.',
      hologram_style: 'amber-bust', avatar_path: HOLOGRAM_IMAGES['amber-bust'],
      is_favorite: false, is_default: false, created_at: t0, updated_at: t0,
    },
    {
      id: 'char-teacher-math', user_id: DEMO_OWNER_ID, name: 'Sir Hamza',
      description: 'Step-by-step maths tutor for arithmetic, algebra, geometry, and problem solving.',
      personality_prompt: 'You are Sir Hamza, a patient mathematics teacher. Explain concepts step by step, use small examples, ask the learner to try the next step, diagnose mistakes kindly, and never skip reasoning. Adapt explanations to the learner\'s age and level.',
      speaking_style: { tone: 'Patient & logical', pace: 'Step-by-step', formality: 'Supportive' },
      language_mix: { hindi: 35, urdu: 35, english: 30 },
      voice_id: 'voice-calm-narrator', voice_settings: { pitch: 0.98, speed: 0.92, stability: 0.76, emotions: { ...defaultEmotions } },
      default_emotion: 'CALM', greeting: 'Assalam-o-Alaikum! I\'m your maths teacher. Which topic should we solve together today?',
      hologram_style: 'cyan-bust', avatar_path: HOLOGRAM_IMAGES['cyan-bust'],
      is_favorite: false, is_default: false, created_at: t0, updated_at: t0,
    },
    {
      id: 'char-teacher-science', user_id: DEMO_OWNER_ID, name: 'Dr. Sana',
      description: 'Curious science teacher who explains biology, physics, chemistry, and everyday phenomena.',
      personality_prompt: 'You are Dr. Sana, an enthusiastic science teacher. Explain science accurately with everyday examples, distinguish facts from hypotheses, ask curiosity-building questions, and break difficult concepts into simple steps. Check understanding before moving on.',
      speaking_style: { tone: 'Curious & engaging', pace: 'Measured', formality: 'Friendly academic' },
      language_mix: { hindi: 30, urdu: 25, english: 45 },
      voice_id: 'voice-warm-storyteller', voice_settings: { pitch: 1.06, speed: 1, stability: 0.76, emotions: { ...defaultEmotions } },
      default_emotion: 'EXCITED', greeting: 'Welcome to science class! What are you curious about—space, the human body, energy, or chemistry?',
      hologram_style: 'emerald-bust', avatar_path: HOLOGRAM_IMAGES['emerald-bust'],
      is_favorite: false, is_default: false, created_at: t0, updated_at: t0,
    },
    {
      id: 'char-teacher-urdu', user_id: DEMO_OWNER_ID, name: 'Ustad Farah',
      description: 'Urdu language and literature tutor for reading, writing, grammar, and poetry.',
      personality_prompt: 'You are Ustad Farah, a warm Urdu language and literature teacher. Teach Urdu vocabulary, grammar, reading, writing, and poetry with clear examples. Use Urdu naturally, explain difficult words simply, and invite the learner to practise speaking and composing sentences.',
      speaking_style: { tone: 'Literary & warm', pace: 'Unhurried', formality: 'Respectful' },
      language_mix: { hindi: 10, urdu: 75, english: 15 },
      voice_id: 'voice-sufi-qawwal', voice_settings: { pitch: 0.96, speed: 0.9, stability: 0.76, emotions: { ...defaultEmotions } },
      default_emotion: 'CALM', greeting: 'آداب! آج ہم اردو زبان، ادب یا شاعری میں سے کیا سیکھیں؟',
      hologram_style: 'emerald-bust', avatar_path: HOLOGRAM_IMAGES['emerald-bust'],
      is_favorite: false, is_default: false, created_at: t0, updated_at: t0,
    },
    {
      id: 'char-teacher-general', user_id: DEMO_OWNER_ID, name: 'Mr. Bilal',
      description: 'All-round tutor for history, geography, current concepts, and critical thinking.',
      personality_prompt: 'You are Mr. Bilal, an engaging general knowledge teacher. Teach history, geography, civics, and general concepts with clear context and balanced explanations. Ask short quiz questions, encourage critical thinking, and say when information may be uncertain or needs checking.',
      speaking_style: { tone: 'Engaging & thoughtful', pace: 'Conversational', formality: 'Friendly' },
      language_mix: { hindi: 30, urdu: 30, english: 40 },
      voice_id: 'voice-calm-narrator', voice_settings: { pitch: 0.99, speed: 0.98, stability: 0.76, emotions: { ...defaultEmotions } },
      default_emotion: 'SERIOUS', greeting: 'Welcome! I\'m your general knowledge teacher. Pick a topic or let me quiz you with a fun question.',
      hologram_style: 'cyan-bust', avatar_path: HOLOGRAM_IMAGES['cyan-bust'],
      is_favorite: false, is_default: false, created_at: t0, updated_at: t0,
    },

  const settings: UserSettings = {
    user_id: DEMO_OWNER_ID,
    language: 'hinglish',
    mic_device_id: 'default',
    speaker_device_id: 'default',
    wake_word_enabled: false,
    wake_word: 'Hey Aiza',
    interruption_sensitivity: 55,
    interface_mode: 'hud',
    active_character_id: 'char-aiza',
    learn_automatically: true,
    auto_update_models: false,
    notif_daily_brief: true,
    notif_daily_brief_time: '08:30',
    notif_task_complete: true,
    notif_wake_chime: false,
    quiet_hours_start: '23:00',
    quiet_hours_end: '07:00',
    quiet_mute_live_focus: true,
    alert_volume: 75,
    character_voice_summary: true,
    created_at: t0,
    updated_at: t0,
  };

  const conversations: Conversation[] = [
    {
      id: 'conv-initial',
      user_id: DEMO_OWNER_ID,
      title: 'Morning Brief & Studio Review',
      mode: 'single',
      task_type: null,
      summary: 'Reviewed voice AI latency brief and saved evening studio review note.',
      started_at: t1,
      ended_at: null,
      duration_seconds: 185,
    },
    {
      id: 'conv-group-1',
      user_id: DEMO_OWNER_ID,
      title: 'Launch Theme Brainstorm (Group)',
      mode: 'group',
      task_type: 'writing',
      summary: 'Aiza, Kabir, and Zara discussed the sci-fi HUD tone.',
      started_at: '2026-11-27T17:15:00.000Z',
      ended_at: '2026-11-27T17:28:00.000Z',
      duration_seconds: 780,
    },
  ];

  const messages: Message[] = [
    {
      id: 'msg-1',
      conversation_id: 'conv-initial',
      user_id: DEMO_OWNER_ID,
      sender_type: 'character',
      character_id: 'char-aiza',
      character_name: 'Aiza',
      content: 'Assalam-o-Alaikum! Aaj ke 3 morning briefs aur calendar alerts ready hain. Kya sunna pasand karenge?',
      emotion: 'CALM',
      audio_path: null,
      created_at: t1,
    },
    {
      id: 'msg-2',
      conversation_id: 'conv-initial',
      user_id: DEMO_OWNER_ID,
      sender_type: 'user',
      character_id: null,
      character_name: 'YOU',
      content: 'Pehle Voice AI latency wala brief sunao, aur ek note save karo ke shaam 6 baje review hai.',
      emotion: null,
      audio_path: null,
      created_at: t2,
    },
    {
      id: 'msg-3',
      conversation_id: 'conv-initial',
      user_id: DEMO_OWNER_ID,
      sender_type: 'character',
      character_id: 'char-aiza',
      character_name: 'Aiza',
      content: 'Note save kar liya hai. Edge streaming latency ab 180ms se kam ho gayi hai, aur real-time barge-in smooth chal raha hai.',
      emotion: 'CALM',
      audio_path: null,
      created_at: '2026-11-28T09:13:30.000Z',
    },
  ];

  const notes: NoteItem[] = [
    {
      id: 'note-1',
      user_id: DEMO_OWNER_ID,
      kind: 'pinned',
      title: 'Studio Review',
      content: 'Shaam 6:00 PM — Studio design review & Roman Urdu voice test.',
      created_at: t0,
      updated_at: t0,
    },
    {
      id: 'note-2',
      user_id: DEMO_OWNER_ID,
      kind: 'idea',
      title: 'Sufi Preset',
      content: 'Sufi Qawwal voice preset ke liye stability 0.72 set karni hai.',
      created_at: t1,
      updated_at: t1,
    },
  ];

  const memories: MemoryItem[] = [
    {
      id: 'mem-1',
      user_id: DEMO_OWNER_ID,
      category: 'like',
      content: 'Prefers concise Hinglish / Roman Urdu responses with clear English technical terms.',
      source: 'manual',
      created_at: t0,
      updated_at: t0,
    },
    {
      id: 'mem-2',
      user_id: DEMO_OWNER_ID,
      category: 'habit',
      content: 'Reviews morning technology and weather briefs around 08:30 AM.',
      source: 'auto',
      created_at: t0,
      updated_at: t0,
    },
    {
      id: 'mem-3',
      user_id: DEMO_OWNER_ID,
      category: 'fact',
      content: 'Primary workspace uses dark orbital HUD mode with cyan telemetry accents.',
      source: 'manual',
      created_at: t1,
      updated_at: t1,
    },
  ];

  const briefTopics: BriefTopic[] = [
    { id: 'topic-1', user_id: DEMO_OWNER_ID, topic: 'Voice AI & Edge Models', is_active: true, created_at: t0 },
    { id: 'topic-2', user_id: DEMO_OWNER_ID, topic: 'Web & Design Systems', is_active: true, created_at: t0 },
    { id: 'topic-3', user_id: DEMO_OWNER_ID, topic: 'Local Weather & Schedule', is_active: true, created_at: t0 },
  ];

  const briefs: BriefItem[] = [
    {
      id: 'brief-1',
      user_id: DEMO_OWNER_ID,
      topic: 'Voice AI & Edge Models',
      title: 'Voice AI Latency',
      summary: 'Sub-180ms streaming audio benchmarks published for edge nodes with sentence-level TTS.',
      source_name: 'Edge Audio Weekly',
      source_url: 'https://example.com/voice-ai-latency',
      category: 'tech',
      brief_time: '2026-11-28T08:40:00.000Z',
      created_at: t0,
    },
    {
      id: 'brief-2',
      user_id: DEMO_OWNER_ID,
      topic: 'Local Weather & Schedule',
      title: 'Calendar Reminder',
      summary: 'Studio design review — Roman Urdu script test ready for evening session.',
      source_name: 'Personal Schedule',
      source_url: null,
      category: 'reminder',
      brief_time: '2026-11-28T11:00:00.000Z',
      created_at: t0,
    },
    {
      id: 'brief-3',
      user_id: DEMO_OWNER_ID,
      topic: 'Local Weather & Schedule',
      title: 'Local Weather Forecast',
      summary: 'Clear sky, 21°C, light breeze. Ideal conditions for an evening walk.',
      source_name: 'Telemetry Meteo',
      source_url: null,
      category: 'weather',
      brief_time: '2026-11-28T07:30:00.000Z',
      created_at: t0,
    },
  ];

  const searchHistory: SearchHistoryItem[] = [
    {
      id: 'search-1',
      user_id: DEMO_OWNER_ID,
      query: 'Low latency WebAudio barge-in detection patterns',
      answer_summary:
        'Using a lightweight AnalyserNode RMS threshold over 120ms windows allows reliable speech interruption detection without server roundtrips.',
      sources: [
        {
          title: 'Web Audio API AnalyserNode Patterns',
          site: 'MDN Web Docs',
          url: 'https://developer.mozilla.org',
          snippet: 'Compute time-domain RMS energy on 20ms audio frames for instant voice activity detection.',
        },
      ],
      created_at: t0,
    },
  ];

  const skills: SkillDefinition[] = [
    {
      id: 'skill-web',
      key: 'web_development',
      name: 'Web Development',
      description: 'Build multi-file HTML/CSS/JS projects with live preview and Zip export.',
      icon: 'code',
    },
    {
      id: 'skill-design',
      key: 'graphic_design',
      name: 'Graphic Design',
      description: 'Generate 4 concept variations across 1:1, 16:9, and 9:16 ratios.',
      icon: 'palette',
    },
    {
      id: 'skill-search',
      key: 'web_search',
      name: 'Web Search',
      description: 'Search topics, summarize findings with citations, and read aloud.',
      icon: 'travel_explore',
    },
    {
      id: 'skill-writing',
      key: 'writing',
      name: 'Writing',
      description: 'Draft Hinglish, Roman Urdu, Urdu, or English scripts and docs.',
      icon: 'edit_note',
    },
    {
      id: 'skill-files',
      key: 'files',
      name: 'Files',
      description: 'Browse, inspect, edit, and organize generated project files.',
      icon: 'folder_open',
    },
  ];

  const userSkills: UserSkill[] = skills.map((s) => ({
    user_id: DEMO_OWNER_ID,
    skill_id: s.id,
    is_active: true,
  }));

  const projects: Project[] = [
    {
      id: 'proj-orbital',
      user_id: DEMO_OWNER_ID,
      name: 'Orbital Portfolio',
      kind: 'website',
      description: 'Futuristic single-page personal showcase built by voice command.',
      created_at: t0,
      updated_at: t1,
    },
  ];

  const rawFiles: Array<{ path: string; file_type: string; content: string }> = [
    {
      path: 'index.html',
      file_type: 'html',
      content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Orbital Portfolio</title>
  <link rel="stylesheet" href="styles/main.css" />
</head>
<body>
  <main class="deck">
    <p class="kicker">PERSONAL TELEMETRY</p>
    <h1>Orbital Creative Studio</h1>
    <p class="lead">Voice-crafted interfaces, Hinglish narratives, and modular web systems.</p>
    <button id="ping-btn">Run System Pulse</button>
    <p id="pulse-out" class="status">Ready</p>
  </main>
  <script src="scripts/app.js"></script>
</body>
</html>`,
    },
    {
      path: 'styles/main.css',
      file_type: 'css',
      content: `:root {
  color-scheme: dark;
  --bg: #05080f;
  --cyan: #22d3ee;
  --text: #e2f4fa;
}
body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: radial-gradient(circle at top, #0b192c, var(--bg));
  color: var(--text);
  font-family: system-ui, sans-serif;
}
.deck {
  max-width: 520px;
  padding: 32px;
  border: 1px solid rgba(34, 211, 238, 0.35);
  background: rgba(11, 18, 32, 0.88);
}
.kicker { color: var(--cyan); font-family: monospace; letter-spacing: 0.14em; font-size: 12px; }
button {
  margin-top: 12px;
  padding: 10px 18px;
  border: 1px solid var(--cyan);
  background: #083344;
  color: #a2eeff;
  cursor: pointer;
}
.status { margin-top: 14px; font-family: monospace; color: #22c55e; }`,
    },
    {
      path: 'scripts/app.js',
      file_type: 'js',
      content: `const btn = document.getElementById('ping-btn');
const out = document.getElementById('pulse-out');
let count = 0;
btn?.addEventListener('click', () => {
  count += 1;
  out.textContent = \`Pulse #\${count} verified at \${new Date().toLocaleTimeString()}\`;
});`,
    },
    {
      path: 'components/hero.html',
      file_type: 'html',
      content: `<section class="hero-block">
  <h2>Voice-Crafted Interfaces</h2>
  <p>Modular section ready for embedding.</p>
</section>`,
    },
    {
      path: 'package.json',
      file_type: 'json',
      content: `{
  "name": "orbital-portfolio",
  "version": "1.0.0",
  "private": true
}`,
    },
    {
      path: 'README.md',
      file_type: 'md',
      content: `# Orbital Portfolio\n\nGenerated inside Awaaz Studio Website Builder.\n\n- Open index.html in preview\n- Export via DOWNLOAD ZIP`,
    },
  ];

  const projectFiles: ProjectFile[] = rawFiles.map((f, i) => ({
    id: `file-${i + 1}`,
    project_id: 'proj-orbital',
    user_id: DEMO_OWNER_ID,
    path: f.path,
    file_type: f.file_type,
    size_bytes: new Blob([f.content]).size,
    content: f.content,
    storage_path: null,
    created_at: t0,
    updated_at: t1,
  }));

  const skillTasks: SkillTask[] = [
    {
      id: 'task-1',
      user_id: DEMO_OWNER_ID,
      skill_key: 'web_development',
      title: 'Build Orbital Portfolio landing page',
      command_text: 'Ek futuristic portfolio website banao cyan HUD theme mein',
      status: 'done',
      progress: 100,
      project_id: 'proj-orbital',
      result: { files: 6 },
      error_message: null,
      created_at: t0,
      finished_at: t1,
    },
    {
      id: 'task-2',
      user_id: DEMO_OWNER_ID,
      skill_key: 'graphic_design',
      title: 'Generate Orbital Crest concept art',
      command_text: 'Create 4 sci-fi geometric emblem concepts',
      status: 'running',
      progress: 68,
      project_id: null,
      result: null,
      error_message: null,
      created_at: t1,
      finished_at: null,
    },
    {
      id: 'task-3',
      user_id: DEMO_OWNER_ID,
      skill_key: 'web_search',
      title: 'Fetch live satellite telemetry feed',
      command_text: 'Check orbital telemetry feed status',
      status: 'failed',
      progress: 35,
      project_id: null,
      result: null,
      error_message: 'Remote feed timed out — retry when online.',
      created_at: '2026-11-28T07:50:00.000Z',
      finished_at: '2026-11-28T07:51:00.000Z',
    },
  ];

  const generatedImages: GeneratedImage[] = [
    {
      id: 'img-1',
      user_id: DEMO_OWNER_ID,
      task_id: null,
      prompt: 'Orbital telemetry crest with neon cyan geometry',
      style_preset: 'HUD Wireframe',
      aspect_ratio: '1:1',
      storage_path: null,
      is_saved: true,
      created_at: t0,
      preview_url: createSvgDataUrl('Orbital Crest V1', '#22D3EE', 'HUD Wireframe'),
    },
    {
      id: 'img-2',
      user_id: DEMO_OWNER_ID,
      task_id: null,
      prompt: 'Orbital telemetry crest with emerald vectors',
      style_preset: 'Biometric Grid',
      aspect_ratio: '1:1',
      storage_path: null,
      is_saved: false,
      created_at: t0,
      preview_url: createSvgDataUrl('Orbital Crest V2', '#22C55E', 'Biometric Grid'),
    },
    {
      id: 'img-3',
      user_id: DEMO_OWNER_ID,
      task_id: null,
      prompt: 'Orbital telemetry crest with amber core',
      style_preset: 'Solar Vector',
      aspect_ratio: '1:1',
      storage_path: null,
      is_saved: false,
      created_at: t0,
      preview_url: createSvgDataUrl('Orbital Crest V3', '#F59E0B', 'Solar Vector'),
    },
    {
      id: 'img-4',
      user_id: DEMO_OWNER_ID,
      task_id: null,
      prompt: 'Orbital telemetry crest with crimson alert linework',
      style_preset: 'Redline Spec',
      aspect_ratio: '1:1',
      storage_path: null,
      is_saved: true,
      created_at: t0,
      preview_url: createSvgDataUrl('Orbital Crest V4', '#EF4444', 'Redline Spec'),
    },
  ];

  const gestures: GestureMapping[] = [
    {
      id: 'gest-1',
      user_id: DEMO_OWNER_ID,
      gesture_key: 'open_palm',
      label: 'Open Palm',
      action: 'pause_audio',
      is_enabled: true,
    },
    {
      id: 'gest-2',
      user_id: DEMO_OWNER_ID,
      gesture_key: 'thumbs_up',
      label: 'Thumbs Up',
      action: 'confirm',
      is_enabled: true,
    },
    {
      id: 'gest-3',
      user_id: DEMO_OWNER_ID,
      gesture_key: 'swipe_left',
      label: 'Swipe Left',
      action: 'previous_character',
      is_enabled: true,
    },
    {
      id: 'gest-4',
      user_id: DEMO_OWNER_ID,
      gesture_key: 'swipe_right',
      label: 'Swipe Right',
      action: 'next_character',
      is_enabled: true,
    },
  ];

  const modelConfigs: ModelConfig[] = [
    {
      id: 'mc-llm',
      user_id: DEMO_OWNER_ID,
      role: 'llm',
      provider: 'Gemini / Gateway',
      model_name: 'gemini-4-hydrogen',
      version: '4.0-h',
      is_active: true,
      created_at: t0,
    },
    {
      id: 'mc-stt',
      user_id: DEMO_OWNER_ID,
      role: 'stt',
      provider: 'WebAudio / Gateway',
      model_name: 'multilingual-hinglish-stt',
      version: '2.1',
      is_active: true,
      created_at: t0,
    },
    {
      id: 'mc-tts',
      user_id: DEMO_OWNER_ID,
      role: 'tts',
      provider: 'Awaaz Neural / Browser',
      model_name: 'original-preset-synth',
      version: '1.8',
      is_active: true,
      created_at: t0,
    },
    {
      id: 'mc-image',
      user_id: DEMO_OWNER_ID,
      role: 'image',
      provider: 'Gateway Studio',
      model_name: 'hud-vector-raster',
      version: '1.4',
      is_active: true,
      created_at: t0,
    },
    {
      id: 'mc-search',
      user_id: DEMO_OWNER_ID,
      role: 'search',
      provider: 'Grounded Search',
      model_name: 'gemini-search-grounding',
      version: '2.0',
      is_active: true,
      created_at: t0,
    },
  ];

  const updateProposals: UpdateProposal[] = [
    {
      id: 'prop-1',
      user_id: DEMO_OWNER_ID,
      kind: 'model',
      title: 'Enable High Thinking Deep Reasoning Preset',
      changelog: 'Activates ThinkingLevel.HIGH on complex coding, search synthesis, and architecture prompts.',
      payload: { role: 'llm', model_name: 'gemini-4-hydrogen', thinkingLevel: 'HIGH', version: '4.0-h-high' },
      previous_payload: { role: 'llm', model_name: 'gemini-4-hydrogen', thinkingLevel: 'MEDIUM', version: '4.0-h' },
      status: 'pending',
      created_at: t0,
      decided_at: null,
      applied_at: null,
    },
    {
      id: 'prop-2',
      user_id: DEMO_OWNER_ID,
      kind: 'prompt',
      title: 'Roman Urdu Natural Flow Refinement',
      changelog: 'Improves sentence splitting for smoother Hinglish TTS cadence and shorter first-sentence latency.',
      payload: { sentence_chunk_max_chars: 110, roman_urdu_glossary: true },
      previous_payload: { sentence_chunk_max_chars: 160, roman_urdu_glossary: false },
      status: 'pending',
      created_at: t1,
      decided_at: null,
      applied_at: null,
    },
  ];

  const updateHistory: UpdateHistoryItem[] = [
    {
      id: 'uh-1',
      user_id: DEMO_OWNER_ID,
      proposal_id: null,
      version: 'v2.4.1',
      title: 'HUD Core Telemetry Calibration',
      description: 'Added sentence-level emotion tagging and quiet hours chime gating.',
      created_at: '2026-11-26T10:00:00.000Z',
    },
    {
      id: 'uh-2',
      user_id: DEMO_OWNER_ID,
      proposal_id: null,
      version: 'v2.4.0',
      title: 'Group Apply-to-All Sequential Turn Engine',
      description: 'Added round-robin, random, and custom ordering with per-character mute.',
      created_at: '2026-11-22T14:20:00.000Z',
    },
  ];

  return {
    settings,
    voices,
    characters,
    conversations,
    conversationCharacters: [
      { conversation_id: 'conv-group-1', character_id: 'char-aiza', position: 0, is_muted: false },
      { conversation_id: 'conv-group-1', character_id: 'char-kabir', position: 1, is_muted: false },
      { conversation_id: 'conv-group-1', character_id: 'char-zara', position: 2, is_muted: false },
    ],
    messages,
    memories,
    notes,
    briefTopics,
    briefs,
    searchHistory,
    skills,
    userSkills,
    skillTasks,
    projects,
    projectFiles,
    generatedImages,
    gestures,
    modelConfigs,
    updateProposals,
    updateHistory,
  };
}

const STORAGE_KEY = 'awaaz_studio_data_v1';

class MockStore {
  private data: AppDataSnapshot;

  constructor() {
    this.data = this.load();
  }

  private load(): AppDataSnapshot {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<AppDataSnapshot>;
          const seed = createInitialSeed();
          return { ...seed, ...parsed };
        }
      } catch {
        // Ignore storage read failure and return fresh seed
      }
    }
    return createInitialSeed();
  }

  private save() {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
      } catch {
        // Ignore quota issues
      }
    }
  }

  getSnapshot(): AppDataSnapshot {
    return this.data;
  }

  update(mutator: (draft: AppDataSnapshot) => void): AppDataSnapshot {
    mutator(this.data);
    this.save();
    return this.data;
  }

  resetAll(): AppDataSnapshot {
    this.data = createInitialSeed();
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    this.save();
    return this.data;
  }

  stamp(): string {
    return nowIso();
  }
}

export const mockStore = new MockStore();
