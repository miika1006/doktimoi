## na-01
Answer: 10 listeners per event by default. This is a soft limit. Additional listeners are allowed, but Node emits a warning to stderr. Change it with `emitter.setMaxListeners(n)` or `events.defaultMaxListeners`.
Sources: events.md:1156-1172

## na-02
Answer: The default backlog is 511 pending connections. The operating system determines the actual queue length.
Sources: net.md:420-423

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Non-integer delays are truncated to integers.
Sources: timers.md:235-243

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after finishing the last response. Setting `server.keepAliveTimeout` to `0` disables this timeout.
Sources: http.md:1913-1930

## na-05
Answer: 16 KiB (16,384 bytes). The default increased from 8 KiB to 16 KiB in Node.js v13.13.0. It can be overridden using `--max-http-header-size` or `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3759-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than 1. The default is 16,384. Specify only one alias. An error occurs when approximately `128 * N * r > maxmem`, which defaults to 32 MiB.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65,536 bytes (64 KiB), or 16 objects in object mode. It is a backpressure threshold, not a hard memory limit.
Sources: stream.md:349-354, stream.md:378-380, stream.md:3456-3468

## na-09
Answer: On all platforms except Windows, the primary process accepts connections and distributes them round-robin (`SCHED_RR`), with adjustments to avoid overloading workers. Windows defaults to operating-system scheduling (`SCHED_NONE`).
Sources: cluster.md:101-109, cluster.md:885-892

## na-10
Answer: Yes. `strict` defaults to `true`, so unknown arguments and arguments with incorrect types throw errors. Set `strict: false` to disable this behavior.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` opens for appending and fails if the path already exists. Use `'ax+'` if reading is also required. Exclusive creation may not work on network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records. The promise-based equivalent is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1306

## na-14
Answer: Port `21`.
Sources: url.md:388-393

## na-15
Answer: `iso-8859-2`, supported by default with full ICU data.
Sources: util.md:1977-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool when `size < (Buffer.poolSize >>> 1)`. The default pool is 8,192 bytes (8 KiB), so the threshold is below 4,096 bytes. The documentation separately describes `allocUnsafe(size).fill(fill)` as including exactly half the pool.
Sources: buffer.md:826-837, buffer.md:868-869, buffer.md:1496-1505

## na-17
Answer: The command-line flag `--max-old-space-size` overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition because another process can change the file between checking and opening it. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2758

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With isolation set to `'none'`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2274-2286, test.md:461-467, test.md:1274-1279

## na-20
Answer: No. `path.basename()` matches suffixes case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation covers generic HTTP POST requests and TCP clients but provides no GraphQL-specific query or MongoDB connection instructions.
Sources: http.md:3888-3921, net.md:11-13

## na-22
Answer: NOT DOCUMENTED. The documentation describes TCP clients and the built-in SQLite module but provides no Kubernetes deployment or PostgreSQL connection instructions.
Sources: net.md:11-13, sqlite.md:1-18

## na-23
Answer: NOT DOCUMENTED. The documentation explains what happens when the connection threshold is reached and that explicitly setting `maxConnections` to `0` drops all incoming connections since v21.0.0, but gives no default value.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documentation demonstrates handling an HTTP `'upgrade'` event and echoing socket data, and describes a browser-compatible `WebSocket` API, but does not document a complete WebSocket server implementation.
Sources: http.md:725-746, http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The documentation describes streaming request bodies without buffering entire requests and specifies header-size and request-timeout defaults, but gives no default maximum request body size.
Sources: http.md:12-16, http.md:3525-3528, http.md:3553-3563