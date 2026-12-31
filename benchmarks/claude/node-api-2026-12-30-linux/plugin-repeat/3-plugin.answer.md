## na-01
Answer: By default you can register 10 listeners for any single event. It is not a hard limit: further listeners are still added, but Node prints a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1015-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (millisecond). Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted as inactivity after the last response has been written, after which the socket is destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1934, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. You can configure it with `--max-http-header-size`, or override it per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode does differ: its default is `16` (objects). This applies to both readable and writable streams. The default was raised in v22.0.0, and `stream.setDefaultHighWaterMark()` can change it.
Sources: stream.md:3464-3481, stream.md:3973-3976, stream.md:3572-3600

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process listens, accepts new connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. The alternative, `SCHED_NONE`, leaves scheduling to the operating system. You can set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:92-112, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws an error (`ERR_PARSE_ARGS_UNKNOWN_OPTION`). With `strict: false`, unknown arguments do not cause that error.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (open for appending) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, "write by owner").
Sources: fs.md:2250-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string (`''`).
Sources: url.md:383-395

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported by default with full ICU data; it is not listed for builds with `small-icu` or with ICU disabled.
Sources: util.md:1986-1991, util.md:2025-2038

## na-16
Answer: It uses the pool when `size` is less than half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`). The default pool size is `8192` bytes, so the threshold is 4 KiB; `poolSize` can be modified. The documents disagree on the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: The command-line flag wins: if `--max-old-space-size` is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error raised if the file does not exist. `fs.exists()` is also deprecated, and its callback takes a single boolean instead of the usual `err` first parameter.
Sources: fs.md:2728, fs.md:2745-2757

## na-19
Answer: The test runner CLI defaults to `os.availableParallelism() - 1` files, configurable with `--test-concurrency`. Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` function is different: its `concurrency` defaults to `false`, meaning one test file at a time.
Sources: cli.md:2283-2286, test.md:461-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names as case-insensitive. For example, `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED
The documents contain no mention of GraphQL or MongoDB; they only cover general building blocks such as HTTP requests with `http.request()`.
Sources: http.md:3803-3861 (checked; index-wide search for "GraphQL" and "MongoDB" found no match)

## na-22
Answer: NOT DOCUMENTED
The documents contain no mention of Kubernetes or PostgreSQL; the nearest deployment material is a note on preparing a deploy image with Corepack for offline use.
Sources: corepack.md:92-100 (checked; index-wide search for "Kubernetes" and "PostgreSQL" found no match)

## na-23
Answer: NOT DOCUMENTED
The documents describe `server.maxConnections` only as an integer threshold at which connections are closed (or, in cluster mode, routed to another worker by default), and say that since v21.0.0 a value of `0` drops all incoming connections (previously it meant `Infinity`), but state no default.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED
The documents describe no built-in WebSocket server; they offer only a browser-compatible `WebSocket` class and an HTTP `'upgrade'` example that writes a raw 101 handshake response and echoes the socket's bytes, which is not presented as a full WebSocket server.
Sources: globals.md:1152-1168, http.md:4229-4236, http.md:712-808

## na-25
Answer: NOT DOCUMENTED
The documents state no request body size limit for `http.createServer`; the related limits they give cover headers, namely `maxHeaderSize` (16 KiB) and `server.maxHeadersCount` (2000).
Sources: http.md:3478-3577 (partly read), http.md:1824-1826, http.md:3757-3764