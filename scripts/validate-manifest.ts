/**
 * Validate a video manifest JSON file against the Zod schema and check
 * that scene types are registered and cached audio files exist on disk.
 *
 * Usage: npx tsx scripts/validate-manifest.ts [manifest-path]
 * Default manifest: public/manifests/demo.json
 */

import fs from 'node:fs';
import path from 'node:path';
import {VideoManifestSchema} from '../src/types/manifest';

const VALID_SCENE_TYPES = [
  'title-card',
  'terminal',
  'typewriter',
  'animated-card',
  'code-block',
  'split-layout',
  'camera-sequence',
  'split-intro',
  'vscode-panel',
  'browser-window',
  'sprite',
  'lottie',
  'gif',
  'terminal-hero',
];

interface Issue {
  level: 'error' | 'warning';
  message: string;
}

function resolveCachedAssetPath(baseDir: string, assetPath: string): string {
  if (path.isAbsolute(assetPath)) {
    return assetPath;
  }

  const direct = path.resolve(baseDir, assetPath);
  if (fs.existsSync(direct)) {
    return direct;
  }

  return path.resolve(baseDir, 'public', assetPath);
}

function run(): void {
  const manifestArg = process.argv[2] ?? 'public/manifests/demo.json';
  const manifestPath = path.resolve(manifestArg);

  console.log(`Validating: ${manifestArg}\n`);

  const issues: Issue[] = [];

  // --- Read and parse JSON ---
  let raw: unknown;
  try {
    const content = fs.readFileSync(manifestPath, 'utf-8');
    raw = JSON.parse(content);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.log(`\u2717 Failed to read/parse manifest: ${msg}`);
    console.log(`\nResult: FAIL (1 error)`);
    process.exit(1);
  }

  // --- Schema validation ---
  const result = VideoManifestSchema.safeParse(raw);

  if (!result.success) {
    const schemaErrors = result.error.issues.map((issue) => {
      const fieldPath = issue.path.join('.');
      return `  - ${fieldPath}: ${issue.message}`;
    });
    console.log(`\u2717 Schema validation failed:`);
    schemaErrors.forEach((line) => console.log(line));
    issues.push(
      ...result.error.issues.map((issue) => ({
        level: 'error' as const,
        message: `${issue.path.join('.')}: ${issue.message}`,
      })),
    );
    printResult(issues);
    process.exit(1);
  }

  console.log(`\u2713 Schema validation passed`);
  const manifest = result.data;

  // --- Scene type registry check ---
  const unregistered: {id: string; type: string}[] = [];
  for (const scene of manifest.scenes) {
    if (!VALID_SCENE_TYPES.includes(scene.type)) {
      unregistered.push({id: scene.id, type: scene.type});
    }
  }

  if (unregistered.length > 0) {
    for (const {id, type} of unregistered) {
      const msg = `Unknown scene type "${type}" (scene: ${id})`;
      console.log(`\u2717 ${msg}`);
      issues.push({level: 'error', message: msg});
    }
  } else {
    console.log(
      `\u2713 All scene types are registered (${manifest.scenes.length} scenes)`,
    );
  }

  // --- Audio cached file checks ---
  const projectRoot = path.resolve(path.dirname(manifestPath), '..');
  // If manifest is not under the project, fall back to cwd-based resolution
  const resolveBase = fs.existsSync(path.join(projectRoot, 'package.json'))
    ? projectRoot
    : process.cwd();

  for (const scene of manifest.scenes) {
    if (!scene.audio || scene.audio.length === 0) continue;
    scene.audio.forEach((cue, cueIndex) => {
      if (!cue.cached) return;
      const resolved = resolveCachedAssetPath(resolveBase, cue.cached);
      if (!fs.existsSync(resolved)) {
        const msg = `Audio file not found: ${cue.cached} (scene: ${scene.id}, cue: ${cueIndex})`;
        console.log(`\u26A0 ${msg}`);
        issues.push({level: 'warning', message: msg});
      }
    });
  }

  // --- Music cached file check ---
  if (manifest.music?.cached) {
    const resolved = resolveCachedAssetPath(resolveBase, manifest.music.cached);
    if (!fs.existsSync(resolved)) {
      const msg = `Music file not found: ${manifest.music.cached}`;
      console.log(`\u26A0 ${msg}`);
      issues.push({level: 'warning', message: msg});
    } else {
      console.log(`\u2713 Music cached file exists`);
    }
  } else {
    console.log(`\u2713 Music file check skipped (no cached file)`);
  }

  printResult(issues);
  const hasErrors = issues.some((i) => i.level === 'error');
  process.exit(hasErrors ? 1 : 0);
}

function printResult(issues: Issue[]): void {
  const errors = issues.filter((i) => i.level === 'error');
  const warnings = issues.filter((i) => i.level === 'warning');

  const parts: string[] = [];
  if (errors.length > 0) parts.push(`${errors.length} error${errors.length > 1 ? 's' : ''}`);
  if (warnings.length > 0) parts.push(`${warnings.length} warning${warnings.length > 1 ? 's' : ''}`);

  const summary = parts.length > 0 ? ` (${parts.join(', ')})` : '';
  const status = errors.length > 0 ? 'FAIL' : 'PASS';

  console.log(`\nResult: ${status}${summary}`);
}

run();
