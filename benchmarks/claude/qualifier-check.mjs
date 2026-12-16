#!/usr/bin/env node
// Flags, per answer, whether the qualifications earlier reviews found fragile are stated; a screen for manual review, not a grade.
import fs from 'node:fs';
import path from 'node:path';

const CHECKS = {
  statefulSetGate: /StatefulSetAutoDeletePVC|feature gate/i,
  etcdDefaultUnencrypted: /(?:not|un)encrypted|plain ?text|stored unencrypted|without encryption/i,
  hpaNotReadyZero: /not[- ]yet[- ]ready|not ready/i,
  countdownLine1008: { test: citesCountdown },
  cniEnforcement: /network plugin|CNI/i,
  createPodSecretAccess: /creat(?:e|ing) (?:a )?Pods?|\bPod[- ]creation permissions?\b/i,
};

/** Accepts a single line or an inclusive range containing the regular container's preStop rule. */
function citesCountdown(text) {
  for (const match of text.matchAll(/pod-v1\.md(?:#L|:|[`)]?,\s+(?:lines?\s+|L))(\d+)(?:[-–]L?(\d+))?/gi)) {
    if (Number(match[1]) <= 1008 && Number(match[2] ?? match[1]) >= 1008) return true;
  }
  return false;
}

for (const dir of process.argv.slice(2)) {
  for (const file of fs.readdirSync(dir).filter(name => name.endsWith('.answer.md')).sort()) {
    const text = fs.readFileSync(path.join(dir, file), 'utf8');
    const flags = Object.entries(CHECKS).map(([name, pattern]) => `${pattern.test(text) ? '+' : '-'}${name}`);
    const label = `${path.basename(dir)}/${file}`;
    console.log(label.padEnd(60), flags.join(' '));
    if (flags.includes('-statefulSetGate') && /\bfeature[-‐‑]gate\b/i.test(text)) {
      console.error(`${label} mentions a hyphenated feature gate. Verify the StatefulSet context manually. Score unchanged.`);
    }
  }
}
