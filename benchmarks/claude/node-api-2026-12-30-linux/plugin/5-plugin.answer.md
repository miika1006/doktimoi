## na-01
Answer: 10 listeners per event by default. It is not a hard cap: more can still be added, but Node prints a trace warning to stderr (`MaxListenersExceededWarning`, "possible EventEmitter memory leak"). Change the limit per emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, process.md:628-638

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response is written, after which the socket is destroyed (`server.keepAliveTimeout`). A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1934, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). It did change: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also constrained by `maxmem`: it is an error when approximately `128 * N * r > maxmem` (default `32 * 1024 * 1024`).
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) for normal streams. Object mode does differ: the default is `16`, counted in objects. This applies to both Readable and Writable streams. The defaults can be read with `stream.getDefaultHighWaterMark(objectMode)` and changed with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481, stream.md:3973-3976, stream.md:3597-3600, stream.md:349-354

## na-09
Answer: Round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers. This is the default on all operating systems except Windows. The alternative, `SCHED_NONE`, leaves distribution to the operating system. The policy can be set through `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`rr` or `none`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws an error (`ERR_PARSE_ARGS_UNKNOWN_OPTION`). With `strict: false`, unknown arguments do not cause an error.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:432-437, dns.md:1301-1307

## na-14
Answer: Port 21. Setting `url.port` to the protocol's default port makes the `port` value the empty string.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. This encoding is in the list supported by default with full ICU data; it is not listed for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1986-1991, util.md:2027-2042

## na-16
Answer: It uses the pool when the requested `size` is less than half of `Buffer.poolSize` (`Buffer.poolSize >>> 1`). The default pool size is 8192 bytes, so the threshold is 4 KiB. The docs are inconsistent on the exact boundary: some passages say "less than", others "less than or equal to" half the pool size.
Sources: buffer.md:826-838, buffer.md:867-869, buffer.md:1502, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If the command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the open/read/write call. Instead, open, read or write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated, and its callback is inconsistent with other Node.js callbacks because it takes only one boolean parameter.
Sources: fs.md:2754-2758, fs.md:2728, fs.md:2745-2749

## na-19
Answer: From the CLI, `os.availableParallelism() - 1` test files run concurrently by default. It does change: with `--experimental-test-isolation` set to `'none'`, `--test-concurrency` is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one test file at a time.
Sources: cli.md:2283-2286, test.md:460-463, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even though Windows usually treats file names case-insensitively. For example, `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB is mentioned anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL is mentioned anywhere in the documents; the nearest text is an unrelated Corepack note about preparing a deploy image without network access.
Sources: corepack.md:92-97

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` only as an integer threshold at which connections are closed (or, in cluster mode, routed to another worker by default), and note that since v21.0.0 a value of `0` drops all connections (previously it was interpreted as `Infinity`), but they state no default.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs cover only a browser-compatible `WebSocket` class with no server counterpart, and an HTTP `'upgrade'` example that writes a bare `101 Web Socket Protocol Handshake` response and echoes raw socket data, which is not presented as a WebSocket server implementation.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:716-808

## na-25
Answer: NOT DOCUMENTED. The docs give no body size limit for `http.createServer`; they document only related limits such as `maxHeaderSize` (16 KiB, headers only) and `server.requestTimeout` (300000 ms to receive the entire request).
Sources: http.md:3517-3577, http.md:1839-1849