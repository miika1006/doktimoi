## na-01
Answer: By default, up to 10 listeners can be registered for any single event. It is not a hard cap: more listeners are still added, but Node prints a trace warning to stderr about a "possible EventEmitter memory leak". Change the limit per emitter with `emitter.setMaxListeners(n)`, which takes precedence, or for all emitters with `events.defaultMaxListeners`. A `defaultMaxListeners` value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1172

## na-02
Answer: 511 (not 512). The actual length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after it finishes writing the last response; then the socket is destroyed (`server.keepAliveTimeout`). A value of `0` disables the keep-alive timeout. Changing the value affects only new connections.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also bounded by memory: it is an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` bytes (64 KiB) for both readable and writable streams. Object mode does differ: its default is `16` (objects). The default was bumped in v22.0.0 and can be changed with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481, stream.md:3597-3600, stream.md:3973-3976, stream.md:3572-3578

## na-09
Answer: By default it uses round-robin (`SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading one. This is the default on all operating systems except Windows, where distribution is left to the operating system (`SCHED_NONE`). Override it with `cluster.schedulingPolicy` before the first worker is spawned or `.setupPrimary()` is called, or with `NODE_CLUSTER_SCHED_POLICY` set to `rr` or `none`.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, that error is not thrown.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or the promise version `dnsPromises.resolveCaa(hostname)`. It returns an array of certification authority authorization (CAA) records.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:432-437

## na-14
Answer: Port 21. When it is the default port for the protocol, `url.port` is the empty string.
Sources: url.md:383-396

## na-15
Answer: `'iso-8859-2'`. It is in the table of encodings supported by default with full ICU data; it is not in the tables for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1986-2038

## na-16
Answer: It uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The default `Buffer.poolSize` is `8192` bytes, so that means allocations under 4 KiB. The documents are inconsistent at the boundary: other passages say "less than or equal to half" of `poolSize`.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1496-1502, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open/read/write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated, and its callback is inconsistent with other Node.js callbacks (a single boolean, no `err`).
Sources: fs.md:2728-2758

## na-19
Answer: From the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files. It does change: with `--experimental-test-isolation=none` the flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, test.md:449-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the extension as case-sensitive, even though Windows usually does not: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:92-105

## na-21
Answer: NOT DOCUMENTED
The indexed documentation contains no mention of GraphQL or MongoDB; it covers only general-purpose modules such as `node:http` and `node:net`.
Sources: none

## na-22
Answer: NOT DOCUMENTED
The indexed documentation contains no mention of Kubernetes or PostgreSQL; the search turned up only passing remarks about deployment, such as preparing a deploy image with Corepack for offline use.
Sources: corepack.md:92-100, http.md:1847-1849

## na-23
Answer: NOT DOCUMENTED
The documents list `server.maxConnections` only as an integer with no stated default, and describe what happens at the threshold (the connection is closed, or in cluster mode routed to another worker by default) and that since v21.0.0 a value of `0` drops all incoming connections, where it was previously interpreted as `Infinity`.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED
The documents describe no built-in WebSocket server; they cover a browser-compatible `WebSocket` global, and an HTTP `'upgrade'` example that writes a raw `101 Web Socket Protocol Handshake` response and echoes the socket, without implementing the full WebSocket protocol.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-787

## na-25
Answer: NOT DOCUMENTED
The `http.createServer` passages I read state no request body size limit or default; they give only limits on headers (`maxHeaderSize` 16 KiB, `maxHeadersCount` 2000) and timeouts.
Sources: http.md:3517-3520, http.md:3528-3536, http.md:3541-3556, http.md:3569-3571, http.md:1824-1826