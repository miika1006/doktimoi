## na-01
Answer: By default, up to `10` listeners can be registered for a single event. This is not a hard limit: more can be added, but Node prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. Change it per emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1015-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer. The default is `1`.
Sources: timers.md:234-248

## na-04
Answer: 5 seconds (`server.keepAliveTimeout` defaults to `5000` ms), counted as inactivity after the last response has been written, after which the socket is destroyed. `0` disables the keep-alive timeout. Changing the value only affects new connections. HTTPS servers have the same default.
Sources: http.md:1913-1934, http.md:3548-3552, https.md:225-233

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. There is also a memory bound: it is an error when (approximately) `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default is `65536` (64 KiB). Object mode differs: its default is `16`. The defaults can be changed with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`) on every OS except Windows: the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. So it is not the same everywhere. In the other approach (`SCHED_NONE`), distribution is left to the operating system: the primary creates the listen socket and sends it to interested workers, which accept connections directly. You can set the policy with `cluster.schedulingPolicy` (frozen once the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-115, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown arguments do not cause an error.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`, which is like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2250-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both return an array of objects with the certification authority authorization (CAA) records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. If the port is set to the protocol's default, `url.port` becomes the empty string (`''`).
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data. It is not in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1979-1991, util.md:2024-2039

## na-16
Answer: It uses the pool when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, so 4 KiB by default). The pool defaults to `8192` bytes, and `Buffer.poolSize` may be modified. The documents disagree on the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: The command-line flag wins. If `--max-old-space-size` is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Open, read or write the file directly instead, and handle the error raised if the file does not exist. `fs.exists()` is also deprecated, and its callback takes a single boolean rather than the usual `err` first parameter.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: From the CLI, concurrency defaults to `os.availableParallelism() - 1` test files (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` option defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, test.md:1271-1279, test.md:1294-1297

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names case-insensitively. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED
The search found no mention of GraphQL or MongoDB anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED
The search found no mention of Kubernetes or PostgreSQL anywhere in the documents; deployment comes up only in passing, such as advice on preparing a deploy image with Corepack and on request timeouts without a reverse proxy.
Sources: corepack.md:92-100, http.md:1847-1849

## na-23
Answer: NOT DOCUMENTED
The documents give only the type (integer), what happens when the threshold is reached (the connection is closed, or in cluster mode routed to another worker by default), and that since v21.0.0 a value of `0` drops all incoming connections, whereas it was previously interpreted as `Infinity`.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED
The documents describe only a browser-compatible `WebSocket` class and an HTTP `'upgrade'` example that writes a raw `101 Web Socket Protocol Handshake` response and echoes the socket's data, not a built-in WebSocket server or how to implement one.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:725-740, http.md:769-787

## na-25
Answer: NOT DOCUMENTED
The `http.createServer` options list no request body size limit; they cover only header size (`maxHeaderSize`, 16 KiB) and the time to receive the entire request (`requestTimeout`, 300000 ms).
Sources: http.md:3517-3577