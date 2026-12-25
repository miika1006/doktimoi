/**
 * The CLI's only network access: the text recognition models and a reachability check before the
 * optional semantic package downloads its embedding model. Each call fails within a bounded
 * time with an error that names the host, so a firewall or offline machine never leaves a
 * build or `embed` waiting.
 */

/** Settings for every process that loads ONNX Runtime: its official builds send usage reports to Microsoft otherwise. */
export const NO_TELEMETRY = { ORT_DISABLE_TELEMETRY: '1' };

/** Seconds without any received data before a download is abandoned; DOKTIMOI_NETWORK_TIMEOUT overrides it. */
export function stallMs() {
  const value = process.env.DOKTIMOI_NETWORK_TIMEOUT;
  if (value === undefined || value === '') return 30_000;
  const seconds = Number(value);
  if (!Number.isFinite(seconds) || seconds < 1 || seconds > 3600) throw new Error('DOKTIMOI_NETWORK_TIMEOUT must be 1-3600 seconds');
  return seconds * 1000;
}

/**
 * Downloads a URL into memory, aborting when no bytes arrive for the stall time, so a slow
 * but working link still completes while a black-holed one fails.
 * @param {string} url
 * @param {{ maxBytes?: number }} [options]
 * @returns {Promise<Buffer>}
 */
export async function download(url, { maxBytes = 200 * 1024 * 1024 } = {}) {
  const limit = stallMs();
  const controller = new AbortController();
  let timer;
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => controller.abort(new Error(`no data for ${limit / 1000}s`)), limit); };
  arm();
  try {
    const response = await fetch(url, { signal: controller.signal, redirect: 'follow' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const parts = [];
    let size = 0;
    for await (const part of response.body) {
      arm();
      size += part.length;
      if (size > maxBytes) throw new Error(`larger than ${Math.round(maxBytes / 1024 / 1024)} MB`);
      parts.push(part);
    }
    return Buffer.concat(parts);
  } catch (error) {
    throw new NetworkError(url, controller.signal.aborted ? controller.signal.reason : error);
  } finally { clearTimeout(timer); }
}

/**
 * Checks that a download URL answers, following redirects to its file host, within the stall time.
 * @param {string} url
 */
export async function checkReachable(url) {
  const limit = stallMs();
  const signal = AbortSignal.timeout(limit);
  try {
    const response = await fetch(url, { method: 'HEAD', signal, redirect: 'follow' });
    // A captive portal or proxy page answers 200 with HTML instead of the file.
    if (!response.ok || /text\/html/i.test(response.headers.get('content-type') ?? '')) throw new Error(`HTTP ${response.status} ${response.headers.get('content-type') ?? ''}`.trim());
    await response.body?.cancel();
  } catch (error) {
    throw new NetworkError(url, signal.aborted ? new Error(`no answer in ${limit / 1000}s`) : error);
  }
}

export class NetworkError extends Error {
  constructor(url, cause) {
    const host = (() => { try { return new URL(url).host; } catch { return url; } })();
    // fetch reports DNS, refused and proxy-blocked connections as "fetch failed" with the reason in cause.
    const reason = [cause?.message, cause?.cause?.code ?? cause?.cause?.message].filter(Boolean).join(': ') || String(cause);
    super(`could not reach ${host} (${reason})`, { cause });
    this.host = host;
  }
}
