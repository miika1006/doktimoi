## na-01
Answer: 10 listeners per event by default; adding more triggers a warning. It is not a hard limit: further listeners are still added, but a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) goes to stderr. Change it per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1015-1024

## na-02
Answer: 511 (not 512). The actual length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1 ms. Non-integer delays are truncated to an integer.
Sources: timers.md:234-244

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` and counted after the last response has been written. `0` disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is 16384. In addition, it is an error when (approximately) `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) for normal streams. Object mode does differ: the default is 16, counted in objects rather than bytes. The defaults can be changed with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, stream.md:3478-3481, stream.md:3973-3976, stream.md:349-354

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. This is the default on every OS except Windows. The alternative, `SCHED_NONE`, leaves scheduling to the operating system. Set the policy with `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or with `NODE_CLUSTER_SCHED_POLICY` (`rr` or `none`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. This error is tied to `strict: true`, so setting `strict: false` avoids it.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2250-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:437

## na-14
Answer: 21. When the URL's port is the default for its protocol, the `port` property is the empty string (`''`).
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This encoding is in the list supported by default with full ICU data; it is not listed for `small-icu` builds or builds with ICU disabled.
Sources: util.md:1979-2029

## na-16
Answer: It uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down), which is 4 KiB by default. The default `Buffer.poolSize` is 8192 bytes and can be modified. The documents are inconsistent at the exact boundary: other passages say "less than or equal to half" `Buffer.poolSize`.
Sources: buffer.md:826-838, buffer.md:866-868, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: The command-line `--max-old-space-size` wins. If it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated, and its callback is non-standard (a single boolean, no `err`).
Sources: fs.md:2754-2758, fs.md:2728, fs.md:2744-2749

## na-19
Answer: With the test runner CLI, the default is `os.availableParallelism() - 1` test files. Yes, it changes: with `--experimental-test-isolation=none`, `--test-concurrency` is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2283-2286, cli.md:1137-1141, test.md:1271-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-105

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the indexed documents, which only cover general networking modules such as `http` and `net`.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the indexed documents; the nearest passages only mention deployment in passing (preparing a deploy image with Corepack, and request timeouts for servers without a reverse proxy).
Sources: corepack.md:92-100, http.md:1847-1849

## na-23
Answer: NOT DOCUMENTED. The documents give `server.maxConnections` only as an integer with no stated default; they describe what happens at the threshold (the connection is closed, or routed to another worker in cluster mode) and say that since v21.0.0 `0` drops all connections, where previously it was interpreted as `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents describe only a global, browser-compatible `WebSocket` implementation (stable, can be disabled with `--no-experimental-websocket`) and the generic HTTP `'upgrade'` event, with no WebSocket server class or procedure found.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:716-725

## na-25
Answer: NOT DOCUMENTED. No request body size limit was found in the `http.createServer` options; the documented size limit covers request headers only (`maxHeaderSize`, default 16 KiB).
Sources: http.md:3517-3520, http.md:3525-3528, http.md:3533-3535, http.md:3541-3559, http.md:3569-3577