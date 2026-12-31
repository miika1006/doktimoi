## na-01
Answer: 10 listeners per event by default. Adding more is allowed, but Node emits a warning to stderr. Change the threshold with `emitter.setMaxListeners(n)` or `events.defaultMaxListeners`.
Sources: events.md:1156-1172

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length.
Sources: net.md:420-423

## na-03
Answer: Delays greater than `2147483647` ms or less than `1` ms are reset to `1` ms. Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5,000 ms (5 seconds) after finishing the last response. Setting `server.keepAliveTimeout` to `0` disables this timeout.
Sources: http.md:1913-1930

## na-05
Answer: 16 KiB (16,384 bytes). The default increased from 8 KiB to 16 KiB in Node.js v13.13.0. It can be overridden with `--max-http-header-size` or `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3759-3764

## na-06
Answer: `cost` must be a power of two greater than 1. The default is `16384`. Its alias is `N`, and only one of the two may be specified. Approximately `128 * N * r > maxmem` causes an error.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65,536 bytes (64 KiB), or 16 objects in object mode. It is a backpressure threshold, not a hard memory limit.
Sources: stream.md:349-354, stream.md:378-380, stream.md:3464-3468, stream.md:3597-3600

## na-09
Answer: On all platforms except Windows, the primary process distributes connections round-robin (`SCHED_RR`), with adjustments to avoid overloading workers. Windows defaults to operating-system scheduling (`SCHED_NONE`), where workers accept connections directly.
Sources: cluster.md:101-109, cluster.md:885-896

## na-10
Answer: Yes. `strict` defaults to `true`, so unknown options and arguments with incorrect types throw errors. Set `strict: false` to disable this behavior.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` opens a file for appending and fails if the path already exists. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8289, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` or its promise-based equivalent, `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1306

## na-14
Answer: Port `21`. Explicitly setting the default port makes the URL's `port` property an empty string.
Sources: url.md:383-393

## na-15
Answer: `iso-8859-2`, supported by default with full ICU data.
Sources: util.md:1977-1991

## na-16
Answer: The shared pool defaults to 8,192 bytes (8 KiB). The allocation documentation specifies sizes below `Buffer.poolSize >>> 1` (4,096 bytes by default), although other passages include exactly half the pool size.
Sources: buffer.md:826-836, buffer.md:868-869, buffer.md:1496-1505, buffer.md:5479-5481

## na-17
Answer: The command-line argument `--max-old-space-size` overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition because another process can change the file's state between checking and opening it. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2758

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With isolation set to `'none'`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2274-2286, test.md:449-465, test.md:1271-1279

## na-20
Answer: No. Suffix matching is case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documentation describes generic HTTP requests, `fetch()` and TCP connections but gives no GraphQL query or MongoDB connection instructions.
Sources: globals.md:491-509, http.md:3766-3768, http.md:3919-3922, net.md:1511-1529

## na-22
Answer: NOT DOCUMENTED. The documentation covers TCP connections and the built-in SQLite module but gives no Kubernetes deployment or PostgreSQL connection instructions.
Sources: net.md:1511-1529, sqlite.md:1-19

## na-23
Answer: NOT DOCUMENTED. The documentation describes what happens when the threshold is reached and states that explicitly setting `0` drops all incoming connections starting in v21.0.0, whereas previously `0` meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documentation provides a browser-compatible `WebSocket` API and an HTTP upgrade example that echoes socket data, but no complete WebSocket server implementation.
Sources: globals.md:1150-1168, http.md:725-746, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The HTTP documentation describes streaming request bodies, a default header limit of 16 KiB and a request timeout, but specifies no default maximum request body size.
Sources: http.md:12-16, http.md:3517-3528, http.md:3553-3563