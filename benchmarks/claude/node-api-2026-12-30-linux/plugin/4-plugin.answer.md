## na-01
Answer: 10 listeners per event by default; adding more triggers a warning. It is not a hard cap: extra listeners are still added, but a "possible EventEmitter memory leak" trace warning goes to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` = unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1009-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1` ms. Non-integer delays are truncated to an integer.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response has been written, then the socket is destroyed (`server.keepAliveTimeout`). A value of `0` disables the keep-alive timeout. Changing the value affects only new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem` (`maxmem` default `32 * 1024 * 1024`).
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) for normal streams. Object mode does differ: the default is `16`, counted in objects rather than bytes. The defaults can be read with `stream.getDefaultHighWaterMark(objectMode)` and changed with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3470-3481, stream.md:346-354

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across workers, with some built-in smarts to avoid overloading one. It is not the same on every OS: this is the default everywhere except Windows. The alternative, `cluster.SCHED_NONE`, leaves scheduling to the operating system. Set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`rr` or `none`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no such error is thrown.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. When the port is the scheme's default, `url.port` is the empty string.
Sources: url.md:381-398

## na-15
Answer: `iso-8859-2`. This is listed under encodings supported with full ICU data; it is not in the lists for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1979-2039

## na-16
Answer: It uses the pool when the requested size is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down), which is 4 KiB by default. The default pool size is 8192 bytes, and `Buffer.poolSize` can be modified. The docs are inconsistent at the boundary: other passages say "less than or equal to half".
Sources: buffer.md:826-838, buffer.md:866-868, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the `fs.open()`, `fs.readFile()` or `fs.writeFile()` call. Open, read or write the file directly and handle the error instead. `fs.exists()` is also deprecated, and its callback takes only a boolean rather than the usual `err` first parameter.
Sources: fs.md:2754-2758, fs.md:2728, fs.md:2745-2749

## na-19
Answer: On the command line, the default is `os.availableParallelism() - 1` test files. Yes, it changes: with `--experimental-test-isolation=none`, `--test-concurrency` is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, test.md:461-463, test.md:1271-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the indexed documentation; it only covers general networking modules such as `http` and `net`.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the indexed documentation; the nearest mention is preparing a deploy image with `corepack pack` for offline environments.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold beyond which connections are closed (or, in cluster mode, routed to another worker), and say that since v21.0.0 `0` drops all connections, where it was previously interpreted as `Infinity`, but they state no default.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs describe a browser-compatible `WebSocket` class and an `http.Server` `'upgrade'` event with a raw example that sends a `101 Web Socket Protocol Handshake` response and echoes the socket, but I found no built-in WebSocket server or instructions for a complete one.
Sources: http.md:712-808, http.md:1650-1658, http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. I found no request body size limit in the docs; they give a header size limit (`maxHeaderSize`, 16 KiB) and a time limit for receiving the entire request (`requestTimeout`, 300000 ms).
Sources: http.md:3517-3577, http.md:1839-1849