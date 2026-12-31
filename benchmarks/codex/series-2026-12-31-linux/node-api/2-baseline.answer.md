## na-01
Answer: 10 listeners per event by default. This is not a hard cap. Additional listeners are allowed, but Node emits a possible memory leak warning to stderr. Change the threshold with `emitter.setMaxListeners(n)` or `events.defaultMaxListeners`.
Sources: events.md:1156-1172

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length through its settings.
Sources: net.md:420-423

## na-03
Answer: A delay greater than `2147483647` ms or less than `1` ms is set to `1` ms. Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after finishing the last response, after which the socket is destroyed. Setting `server.keepAliveTimeout` to `0` disables this behavior.
Sources: http.md:1913-1933

## na-05
Answer: 16 KiB (16,384 bytes). The default increased from 8 KiB to 16 KiB in Node.js v13.13.0. It can be overridden with `--max-http-header-size` or the server's `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` must be a power of two greater than 1. The default is `16384`. Its alias is `N`, and only one may be specified. Approximately `128 * N * r > maxmem` also causes an error.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4354-4355

## na-08
Answer: The general default `highWaterMark` is 65,536 bytes (64 KiB), or 16 objects in object mode. It is a backpressure threshold, not a hard memory limit.
Sources: stream.md:350-354, stream.md:378-380, stream.md:3464-3468, stream.md:3597-3600

## na-09
Answer: On all operating systems except Windows, the primary process accepts connections and distributes them round-robin (`SCHED_RR`), with adjustments to avoid overloading workers. Windows defaults to OS-managed scheduling (`SCHED_NONE`), where workers accept connections directly.
Sources: cluster.md:101-109, cluster.md:885-896

## na-10
Answer: Yes. `strict` defaults to `true`, so unknown arguments and arguments with incorrect types throw errors. Set `strict: false` to disable this behavior.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'` opens a file for appending but fails if the path exists. Use `'ax+'` if reading is also required. Exclusive creation may not work on network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`.
Sources: dns.md:592-614

## na-14
Answer: Port `21`.
Sources: url.md:385-395

## na-15
Answer: `'iso-8859-2'` on builds with full ICU data.
Sources: util.md:1977-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool for allocations smaller than `Buffer.poolSize >>> 1`, which is 4,096 bytes with the default pool size of 8,192 bytes (8 KiB). The documentation inconsistently includes equality in its separate discussion of `Buffer.allocUnsafe(size).fill(fill)`.
Sources: buffer.md:826-836, buffer.md:867-869, buffer.md:1496-1505

## na-17
Answer: The command-line `--max-old-space-size` value overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting. This V8 flag cannot be supplied through the Worker's `execArgv` option.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition because another process can change the file's state between the existence check and the open operation. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2758

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With `--experimental-test-isolation=none`, concurrency is 1 and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2274-2286, test.md:1245, test.md:1271-1279

## na-20
Answer: No. Suffix matching is case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documentation describes built-in `fetch()`, HTTP clients and TCP connections, but gives no GraphQL query or MongoDB connection procedure.
Sources: globals.md:502-509, http.md:9-16, net.md:11-13

## na-22
Answer: NOT DOCUMENTED. The documentation covers TCP networking and built-in SQLite database access, but gives no Kubernetes deployment or PostgreSQL connection procedure.
Sources: net.md:11-13, sqlite.md:1-22

## na-23
Answer: NOT DOCUMENTED. The documentation explains what happens when `server.maxConnections` is reached and that explicitly setting it to `0` drops all incoming connections starting in v21.0.0, but gives no default value.
Sources: net.md:601-622

## na-24
Answer: NOT DOCUMENTED. The documentation describes a browser-compatible `WebSocket` API and demonstrates an HTTP `'upgrade'` handler that sends a `101` response and echoes socket data, but gives no complete WebSocket server implementation.
Sources: globals.md:1150-1168, http.md:725-746, http.md:1637-1662

## na-25
Answer: NOT DOCUMENTED. The documentation describes streaming large request bodies, a default 16 KiB request header limit and a 300,000 ms request timeout, but specifies no default maximum request body size.
Sources: http.md:12-16, http.md:3548-3562