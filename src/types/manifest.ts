import {z} from 'zod';

export const TransitionSchema = z.object({
  type: z
    .enum([
      'fade',
      'slide',
      'wipe',
      'none',
      'scale-rotate',
      'scale-slide',
      'zoom-in',
      'zoom-out',
      'camera-zoom',
    ])
    .default('fade'),
  durationMs: z.number().default(500),
  target: z
    .object({
      left: z.number().min(0).max(1),
      top: z.number().min(0).max(1),
      width: z.number().min(0.01).max(1),
      height: z.number().min(0.01).max(1),
    })
    .optional(),
});

export const AudioCueSchema = z.object({
  prompt: z.string(),
  triggerMs: z.number().default(0),
  durationS: z.number().optional(),
  volume: z.number().min(0).max(1).default(0.7),
  cached: z.string().optional(),
});

export const SceneSchema = z.object({
  id: z.string(),
  type: z.string(),
  durationMs: z.number(),
  data: z.record(z.unknown()),
  transition: TransitionSchema.optional(),
  audio: z.array(AudioCueSchema).default([]),
});

export const ThemeSchema = z.object({
  bgColor: z.string().default('#0a0a0a'),
  primaryColor: z.string(),
  accentColor: z.string(),
  textColor: z.string().default('#ffffff'),
  fontFamily: z
    .string()
    .default(
      'Source Sans 3, Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif',
    ),
  monoFontFamily: z
    .string()
    .default(
      'Fira Code, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    ),
  serifFontFamily: z
    .string()
    .default('DM Serif Display, Georgia, "Times New Roman", serif'),
});

export const MusicSchema = z.object({
  prompt: z.string(),
  durationMs: z.number(),
  volume: z.number().min(0).max(1).default(0.15),
  cached: z.string().optional(),
});

export const VideoManifestSchema = z.object({
  meta: z.object({
    title: z.string(),
    fps: z.number().default(30),
    width: z.number().default(1920),
    height: z.number().default(1080),
    loop: z.boolean().default(false),
  }),
  theme: ThemeSchema,
  music: MusicSchema.optional(),
  scenes: z.array(SceneSchema).min(1),
});

export type Transition = z.infer<typeof TransitionSchema>;
export type AudioCue = z.infer<typeof AudioCueSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type Theme = z.infer<typeof ThemeSchema>;
export type Music = z.infer<typeof MusicSchema>;
export type VideoManifest = z.infer<typeof VideoManifestSchema>;
