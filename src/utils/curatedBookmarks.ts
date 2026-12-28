export interface CuratedFolder {
  id: string;
  title: string;
  description: string;
  items: {
    label: string;
    url: string;
    glyph?: string;
  }[];
}

export const CURATED_BOOKMARK_FOLDERS: CuratedFolder[] = [
  {
    id: 'ai-assistant-gallery',
    title: 'ai assistant Gallery',
    description: 'Top AI assistants & generative AI platforms',
    items: [
      { label: 'Google AI Studio', url: 'https://aistudio.google.com/', glyph: 'G' },
      { label: 'Gemini', url: 'https://gemini.google.com/', glyph: '✦' },
      { label: 'ChatGPT', url: 'https://chatgpt.com/', glyph: 'C' },
      { label: 'Grok', url: 'https://grok.com/', glyph: 'X' },
      { label: 'Claude AI', url: 'https://claude.ai/', glyph: 'Cl' },
      { label: 'Perplexity', url: 'https://www.perplexity.ai/', glyph: 'P' },
      { label: 'DeepSeek', url: 'https://chat.deepseek.com/', glyph: 'D' },
      { label: 'Hugging Face', url: 'https://huggingface.co/chat', glyph: 'H' },
    ],
  },
  {
    id: 'social-media-tool',
    title: 'social mediar tool',
    description: 'YouTube, Facebook, TikTok analytics, SEO & monetization tools',
    items: [
      { label: 'YouTube Studio', url: 'https://studio.youtube.com/', glyph: 'YT' },
      { label: 'Facebook Creator', url: 'https://business.facebook.com/', glyph: 'FB' },
      { label: 'TikTok Creator', url: 'https://www.tiktok.com/creator-center', glyph: 'TT' },
      { label: 'Google Analytics', url: 'https://analytics.google.com/', glyph: 'A' },
      { label: 'Buffer', url: 'https://buffer.com/', glyph: 'B' },
      { label: 'Hootsuite', url: 'https://www.hootsuite.com/', glyph: 'H' },
      { label: 'Canva', url: 'https://www.canva.com/', glyph: 'Cv' },
      { label: 'TinyPNG', url: 'https://tinypng.com/', glyph: 'Tp' },
    ],
  },
  {
    id: 'mobile-dev',
    title: 'Mobile Development (মোবাইল দিয়ে ডেভেলপ)',
    description: 'Build apps & websites directly from Android / mobile browser',
    items: [
      { label: 'GitHub Mobile Web', url: 'https://github.com/', glyph: 'Gh' },
      { label: 'StackBlitz', url: 'https://stackblitz.com/', glyph: 'Sb' },
      { label: 'CodePen', url: 'https://codepen.io/', glyph: 'Cp' },
      { label: 'Vercel', url: 'https://vercel.com/', glyph: 'V' },
      { label: 'Netlify', url: 'https://www.netlify.com/', glyph: 'N' },
      { label: 'Replit', url: 'https://replit.com/', glyph: 'Rp' },
    ],
  },
  {
    id: 'pc-dev',
    title: 'PC & Pro Development (পিসি দিয়ে ডিপ্লয়)',
    description: 'Advanced development environments, deployment & cloud tools',
    items: [
      { label: 'VS Code Web', url: 'https://vscode.dev/', glyph: 'Vs' },
      { label: 'Firebase Console', url: 'https://console.firebase.google.com/', glyph: 'Fb' },
      { label: 'Google Cloud Console', url: 'https://console.cloud.google.com/', glyph: 'Gc' },
      { label: 'Docker Hub', url: 'https://hub.docker.com/', glyph: 'Dk' },
      { label: 'Postman Web', url: 'https://web.postman.co/', glyph: 'Pm' },
      { label: 'Supabase', url: 'https://supabase.com/', glyph: 'Sp' },
    ],
  },
];
