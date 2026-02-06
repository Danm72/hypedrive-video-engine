/**
 * Generate all audio assets (SFX + music) for a video manifest via ElevenLabs API.
 *
 * Reads the manifest, hashes each audio prompt for caching, calls ElevenLabs for
 * anything not already cached, and writes cached paths back into the manifest.
 *
 * Usage:
 *   npx tsx scripts/generate-audio.ts [manifest-path] [--dry-run] [--yes]
 *
 * Default manifest: public/manifests/demo.json
 */

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import readline from 'node:readline';
import {VideoManifestSchema} from '../src/types/manifest';
import type {VideoManifest} from '../src/types/manifest';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CACHE_DIR = path.resolve('public/audio');
const DEFAULT_MANIFEST = 'public/manifests/demo.json';
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

const ELEVENLABS_SFX_URL = 'https://api.elevenlabs.io/v1/sound-generation';
const ELEVENLABS_MUSIC_URL = 'https://api.elevenlabs.io/v1/music';

// Rough per-request cost estimates (USD)
const COST_PER_SFX = 0.07;
const COST_PER_MUSIC = 0.15;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface AudioJob {
  kind: 'sfx' | 'music';
  prompt: string;
  /** SFX duration in seconds, music duration in milliseconds */
  duration: number;
  hash: string;
  cachePath: string;
  /** Whether the file already exists in cache */
  cached: boolean;
  /** Back-reference so we can write the cached path into the manifest */
  applyPath: (relativePath: string) => void;
}

type JobResult =
  | {status: 'generated'; job: AudioJob}
  | {status: 'cached'; job: AudioJob}
  | {status: 'failed'; job: AudioJob; error: string};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function hashKey(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex').slice(0, 16);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function formatCost(usd: number): string {
  return `$${usd.toFixed(2)}`;
}

function ask(question: string): Promise<string> {
  const rl = readline.createInterface({input: process.stdin, output: process.stdout});
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// ---------------------------------------------------------------------------
// ElevenLabs API calls with retry
// ---------------------------------------------------------------------------

async function fetchWithRetry(
  url: string,
  options: RequestInit,
  label: string,
): Promise<ArrayBuffer> {
  let lastError = '';
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    if (attempt > 0) {
      const delayMs = BASE_DELAY_MS * Math.pow(2, attempt - 1);
      console.log(`    Retry ${attempt}/${MAX_RETRIES - 1} for "${label}" after ${delayMs}ms...`);
      await sleep(delayMs);
    }

    const response = await fetch(url, options);

    if (response.ok) {
      return await response.arrayBuffer();
    }

    lastError = `${response.status} ${response.statusText}`;

    // Don't retry on 4xx (except 429 rate limit)
    if (response.status !== 429 && response.status >= 400 && response.status < 500) {
      break;
    }
  }

  throw new Error(lastError);
}

async function generateSfx(
  apiKey: string,
  prompt: string,
  durationS: number,
): Promise<ArrayBuffer> {
  return fetchWithRetry(
    ELEVENLABS_SFX_URL,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: prompt,
        duration_seconds: durationS,
        prompt_influence: 0.3,
        model_id: 'eleven_text_to_sound_v2',
      }),
    },
    prompt,
  );
}

async function generateMusic(
  apiKey: string,
  prompt: string,
  durationMs: number,
): Promise<ArrayBuffer> {
  return fetchWithRetry(
    ELEVENLABS_MUSIC_URL,
    {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        music_length_ms: durationMs,
        model_id: 'music_v1',
        force_instrumental: true,
      }),
    },
    prompt,
  );
}

// ---------------------------------------------------------------------------
// Build job list from manifest
// ---------------------------------------------------------------------------

function buildJobs(manifest: VideoManifest): AudioJob[] {
  const jobs: AudioJob[] = [];

  // Scene SFX
  for (const scene of manifest.scenes) {
    for (let i = 0; i < scene.audio.length; i++) {
      const cue = scene.audio[i];
      const durationS = cue.durationS ?? 2;
      const key = `${cue.prompt}:${durationS}`;
      const hash = hashKey(key);
      const relativePath = `audio/sfx/${hash}.mp3`;
      const cachePath = path.join(CACHE_DIR, 'sfx', `${hash}.mp3`);

      jobs.push({
        kind: 'sfx',
        prompt: cue.prompt,
        duration: durationS,
        hash,
        cachePath,
        cached: fs.existsSync(cachePath),
        applyPath: (p: string) => {
          scene.audio[i].cached = p;
        },
      });
    }
  }

  // Background music
  if (manifest.music) {
    const music = manifest.music;
    const key = `${music.prompt}:${music.durationMs}`;
    const hash = hashKey(key);
    const relativePath = `audio/music/${hash}.mp3`;
    const cachePath = path.join(CACHE_DIR, 'music', `${hash}.mp3`);

    jobs.push({
      kind: 'music',
      prompt: music.prompt,
      duration: music.durationMs,
      hash,
      cachePath,
      cached: fs.existsSync(cachePath),
      applyPath: (p: string) => {
        music.cached = p;
      },
    });
  }

  return jobs;
}

// ---------------------------------------------------------------------------
// Cost estimation & confirmation
// ---------------------------------------------------------------------------

function printPlan(jobs: AudioJob[]): void {
  const sfxJobs = jobs.filter((j) => j.kind === 'sfx');
  const musicJobs = jobs.filter((j) => j.kind === 'music');
  const cachedJobs = jobs.filter((j) => j.cached);
  const toGenerate = jobs.filter((j) => !j.cached);

  const sfxToGenerate = toGenerate.filter((j) => j.kind === 'sfx');
  const musicToGenerate = toGenerate.filter((j) => j.kind === 'music');

  const sfxCost = sfxJobs.length * COST_PER_SFX;
  const musicCost = musicJobs.length * COST_PER_MUSIC;
  const generateCost =
    sfxToGenerate.length * COST_PER_SFX + musicToGenerate.length * COST_PER_MUSIC;

  console.log('Audio generation plan:');
  console.log(`  SFX:   ${sfxJobs.length} clip${sfxJobs.length !== 1 ? 's' : ''} (~${formatCost(sfxCost)})`);
  console.log(`  Music: ${musicJobs.length} track${musicJobs.length !== 1 ? 's' : ''} (~${formatCost(musicCost)})`);
  console.log(`  Total: ~${formatCost(sfxCost + musicCost)}`);
  console.log('');

  if (cachedJobs.length > 0) {
    console.log(`Cached: ${cachedJobs.length} clip${cachedJobs.length !== 1 ? 's' : ''} (skipped)`);
  }

  if (toGenerate.length > 0) {
    const parts: string[] = [];
    if (sfxToGenerate.length > 0) parts.push(`${sfxToGenerate.length} SFX`);
    if (musicToGenerate.length > 0) parts.push(`${musicToGenerate.length} music`);
    console.log(`To generate: ${parts.join(' + ')} (~${formatCost(generateCost)})`);
  } else {
    console.log('Everything cached - nothing to generate.');
  }

  console.log('');
}

// ---------------------------------------------------------------------------
// Execute jobs
// ---------------------------------------------------------------------------

async function executeJobs(apiKey: string, jobs: AudioJob[]): Promise<JobResult[]> {
  const results: JobResult[] = [];

  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    const index = `[${i + 1}/${jobs.length}]`;
    const kindLabel = job.kind === 'sfx' ? 'SFX' : 'Music';
    const durationLabel =
      job.kind === 'sfx' ? `${job.duration}s` : `${(job.duration / 1000).toFixed(1)}s`;

    process.stdout.write(`${index} ${kindLabel}: "${job.prompt}" (${durationLabel})`);

    if (job.cached) {
      console.log(` \u2192 \u2713 cached`);
      const subdir = job.kind === 'sfx' ? 'sfx' : 'music';
      job.applyPath(`audio/${subdir}/${job.hash}.mp3`);
      results.push({status: 'cached', job});
      continue;
    }

    try {
      let audioData: ArrayBuffer;

      if (job.kind === 'sfx') {
        audioData = await generateSfx(apiKey, job.prompt, job.duration);
      } else {
        audioData = await generateMusic(apiKey, job.prompt, job.duration);
      }

      fs.writeFileSync(job.cachePath, Buffer.from(audioData));

      const subdir = job.kind === 'sfx' ? 'sfx' : 'music';
      const relativePath = `audio/${subdir}/${job.hash}.mp3`;
      job.applyPath(relativePath);

      console.log(` \u2192 \u2713 generated (${relativePath})`);
      results.push({status: 'generated', job});
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.log(` \u2192 \u2717 failed (${message})`);
      results.push({status: 'failed', job, error: message});
    }
  }

  return results;
}

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------

function printSummary(results: JobResult[], manifestPath: string, didUpdate: boolean): void {
  const generated = results.filter((r) => r.status === 'generated').length;
  const cached = results.filter((r) => r.status === 'cached').length;
  const failed = results.filter((r) => r.status === 'failed').length;

  console.log('');
  console.log(`Summary: ${generated} generated, ${cached} cached, ${failed} failed`);

  if (didUpdate) {
    console.log(`Manifest updated: ${manifestPath}`);
  }
}

// ---------------------------------------------------------------------------
// Asset index for reuse
// ---------------------------------------------------------------------------

interface AssetEntry {
  hash: string;
  kind: 'sfx' | 'music';
  prompt: string;
  duration: number;
  durationUnit: 's' | 'ms';
  file: string;
  generatedAt: string;
}

function updateAssetIndex(results: JobResult[]): void {
  const indexPath = path.join(CACHE_DIR, 'index.json');

  let index: AssetEntry[] = [];
  try {
    const existing = fs.readFileSync(indexPath, 'utf-8');
    index = JSON.parse(existing);
  } catch {
    // No existing index, start fresh
  }

  const existingHashes = new Set(index.map((e) => e.hash));

  for (const result of results) {
    if (result.status === 'failed') continue;
    const job = result.job;
    if (existingHashes.has(job.hash)) continue;

    index.push({
      hash: job.hash,
      kind: job.kind,
      prompt: job.prompt,
      duration: job.duration,
      durationUnit: job.kind === 'sfx' ? 's' : 'ms',
      file: `audio/${job.kind === 'sfx' ? 'sfx' : 'music'}/${job.hash}.mp3`,
      generatedAt: new Date().toISOString(),
    });
  }

  fs.writeFileSync(indexPath, JSON.stringify(index, null, 2) + '\n', 'utf-8');
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main(): Promise<void> {
  // Parse CLI args
  const args = process.argv.slice(2);
  const flags = new Set(args.filter((a) => a.startsWith('--')));
  const positional = args.filter((a) => !a.startsWith('--'));

  const dryRun = flags.has('--dry-run');
  const autoYes = flags.has('--yes');
  const manifestArg = positional[0] ?? DEFAULT_MANIFEST;
  const manifestPath = path.resolve(manifestArg);

  // Check API key (unless dry-run)
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!dryRun && !apiKey) {
    console.error('Error: ELEVENLABS_API_KEY environment variable is not set.');
    console.error('Set it in your .env file or export it before running this script.');
    process.exit(1);
  }

  // Read and validate manifest
  let rawJson: string;
  try {
    rawJson = fs.readFileSync(manifestPath, 'utf-8');
  } catch {
    console.error(`Error: Could not read manifest at ${manifestPath}`);
    process.exit(1);
  }

  let rawData: unknown;
  try {
    rawData = JSON.parse(rawJson);
  } catch {
    console.error(`Error: Invalid JSON in ${manifestPath}`);
    process.exit(1);
  }

  const parsed = VideoManifestSchema.safeParse(rawData);
  if (!parsed.success) {
    console.error('Error: Manifest failed schema validation:');
    for (const issue of parsed.error.issues) {
      console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
    }
    process.exit(1);
  }

  const manifest = parsed.data;
  console.log(`Manifest: ${manifestArg} ("${manifest.meta.title}")\n`);

  // Ensure cache directory exists
  fs.mkdirSync(CACHE_DIR, {recursive: true});
  fs.mkdirSync(path.join(CACHE_DIR, 'sfx'), {recursive: true});
  fs.mkdirSync(path.join(CACHE_DIR, 'music'), {recursive: true});

  // Build jobs
  const jobs = buildJobs(manifest);

  if (jobs.length === 0) {
    console.log('No audio cues or music found in manifest. Nothing to do.');
    return;
  }

  // Show plan
  printPlan(jobs);

  if (dryRun) {
    console.log('Dry run complete. No audio was generated.');
    return;
  }

  const toGenerate = jobs.filter((j) => !j.cached);

  if (toGenerate.length === 0) {
    // Still apply cached paths to manifest
    for (const job of jobs) {
      const subdir = job.kind === 'sfx' ? 'sfx' : 'music';
      job.applyPath(`audio/${subdir}/${job.hash}.mp3`);
    }
    const updatedJson = JSON.stringify(manifest, null, 2) + '\n';
    fs.writeFileSync(manifestPath, updatedJson, 'utf-8');
    updateAssetIndex(jobs.map((j) => ({status: 'cached' as const, job: j})));
    printSummary(
      jobs.map((j) => ({status: 'cached' as const, job: j})),
      manifestArg,
      true,
    );
    return;
  }

  // Confirm
  if (!autoYes) {
    const answer = await ask('Proceed? (y/N) ');
    if (answer.toLowerCase() !== 'y') {
      console.log('Aborted.');
      process.exit(0);
    }
    console.log('');
  }

  // Execute
  const results = await executeJobs(apiKey!, jobs);

  // Update manifest with successful results
  const hasAnySuccess = results.some((r) => r.status === 'generated' || r.status === 'cached');

  if (hasAnySuccess) {
    const updatedJson = JSON.stringify(manifest, null, 2) + '\n';
    fs.writeFileSync(manifestPath, updatedJson, 'utf-8');
  }

  updateAssetIndex(results);

  printSummary(results, manifestArg, hasAnySuccess);

  // Exit with error code if anything failed
  const hasFailed = results.some((r) => r.status === 'failed');
  if (hasFailed) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
