// Output changes that wait for paired agent runs ship off by default and are switched on per run
// with DOKTIMOI_EXPERIMENT=name[,name...], so the benchmark arms differ only in that variable.
// Known names: next-read (one merged Next: read line).

/** The experiment names switched on in `env`. */
export function experiments(env = process.env) {
  return new Set(String(env.DOKTIMOI_EXPERIMENT ?? '').split(',').map(name => name.trim()).filter(Boolean));
}
