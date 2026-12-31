## na-01
Answer: 10 listeners per event by default. It is not a hard cap: further listeners are still added, but Node prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. That property throws a `RangeError` if the value is not a positive number.
Sources: events.md:1156-1201

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` ms. Non-integer delays are truncated to an integer. The default is also `1`.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response is written, set by `server.keepAliveTimeout`. The socket is then destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1934, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. Configure it with `--max-http-header-size`, or override it per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. Memory is also bounded: it is an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode does differ: its default is `16`, counted in objects rather than bytes. For streams operating on (but not decoding) strings, the value counts UTF-16 code units. The defaults can be changed with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, stream.md:3478-3481, stream.md:349-354

## na-09
Answer: Round-robin (`cluster.SCHED_RR`) by default on every OS except Windows. The primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading one. The alternative, `cluster.SCHED_NONE`, leaves scheduling to the operating system. Set the policy with `cluster.schedulingPolicy` (frozen once the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`rr` or `none`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an option not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown arguments do not cause an error.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append), but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. Setting `url.port` to the protocol's default port makes the `port` value the empty string (`''`).
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: When the requested size is less than half the pool size (`Buffer.poolSize >>> 1`, i.e. 4 KiB by default). The pool, `Buffer.poolSize`, is `8192` bytes by default and can be modified. The docs are inconsistent at the exact boundary: some passages say "less than" half, others "less than or equal to" half. `Buffer.allocUnsafeSlow()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:867-870, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated, and its callback is inconsistent with other Node.js callbacks because it takes only one boolean parameter.
Sources: fs.md:2754-2758, fs.md:2728, fs.md:2745-2749

## na-19
Answer: On the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` files. Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one test file at a time.
Sources: cli.md:2283-2286, test.md:461-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-105

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears in the indexed documentation, which covers only general-purpose networking modules such as `node:http` and `node:net`.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears in the indexed documentation; the nearest passage only mentions using `corepack pack` when preparing a deploy image without network access.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer threshold without stating a default; at the threshold connections are closed (or routed to another worker in cluster mode), and since v21.0.0 a value of `0` drops all incoming connections, where it was previously interpreted as `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` class and an HTTP `'upgrade'` example that sends a raw 101 handshake and echoes the socket's data, not a WebSocket server API or how to implement the protocol.
Sources: http.md:4229-4236, http.md:716-808, globals.md:1152-1168

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` passages I read give no request body size limit; they give a header size limit (`maxHeaderSize`, 16 KiB) and a time limit for receiving the entire request (`server.requestTimeout`, 300000 ms).
Sources: http.md:3517-3556, http.md:1839-1849