## na-01
Answer: The default is 10 listeners per event. Going over that prints a warning, mainly to help find memory leaks. It is not a hard cap: the emitter still accepts more listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` on an emitter takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1173

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket. You can change it with the `keepAliveTimeout` option or `server.keepAliveTimeout`.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may set only one of `cost` and `N`. A related limit: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5130-5170, crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode is different: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these defaults.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and hands them to the workers in turn, with some checks to avoid overloading a worker. This is the default on every OS except Windows, where the OS does the distribution (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:101-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve CAA records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1988-1991

## na-16
Answer: `allocUnsafe` uses the pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. (The same file also says "less than or equal to half" in another place.) `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `Buffer.alloc(size, fill)` never uses the pool.
Sources: buffer.md:826-830, buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2754-2758

## na-19
Answer: From the CLI, the default is `os.availableParallelism() - 1` test files at once. Yes, it changes: with `--experimental-test-isolation=none`, the `--test-concurrency` flag is ignored and concurrency is one. The default isolation is `'process'`. For the programmatic `run()`, `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2287, cli.md:1135-1141, test.md:1271-1279

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL. "Deploy" appears only in other contexts, such as Corepack's offline workflow and the HTTP server timeout notes.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens when the threshold is reached: outside cluster mode the connection is closed; in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. No default value is given.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server. The only related material is an `http` example that handles the `'upgrade'` event by writing an `HTTP/1.1 101` handshake and echoing the socket back.
Sources: http.md:712-767

## na-25
Answer: NOT DOCUMENTED. `http.createServer` options have no body-size limit. The related defaults are `maxHeaderSize` (16384 bytes), `requestTimeout` (300000 ms) and `headersTimeout` (60000 ms).
Sources: http.md:3517-3577