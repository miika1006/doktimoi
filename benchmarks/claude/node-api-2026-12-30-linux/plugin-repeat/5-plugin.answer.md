## na-01
Answer: 10 listeners per event by default; going over that prints a warning. It is not a hard cap: more listeners are still added, and a "possible EventEmitter memory leak" trace warning goes to stderr. Change the limit per emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1156-1201, events.md:1015-1024

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (ms). Non-integer delays are truncated to an integer.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the last response has been written, then the socket is destroyed (`server.keepAliveTimeout`). `0` disables the keep-alive timeout. Changing the value affects only new connections.
Sources: http.md:1913-1934, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when approximately `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) for normal streams. Yes, object mode differs: the default is `16`, counted in objects. `stream.getDefaultHighWaterMark(objectMode)` returns the current default, and `stream.setDefaultHighWaterMark()` changes it.
Sources: stream.md:3464-3481, stream.md:3597-3600, stream.md:3973-3976, stream.md:349-354

## na-09
Answer: Round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers. This is the default on every OS except Windows. The other method has the primary create the listen socket and send it to interested workers, which accept connections directly (`SCHED_NONE` leaves scheduling to the OS). The policy is set with `cluster.schedulingPolicy`, and is effectively frozen once the first worker is spawned or `.setupPrimary()` is called.
Sources: cluster.md:98-115, cluster.md:879-892

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown arguments do not throw.
Sources: util.md:1509-1512, errors.md:2418-2427

## na-11
Answer: `'ax'`: like `'a'` (append), but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8286-8294, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:437

## na-14
Answer: 21. Setting the port to the protocol's default makes `url.port` the empty string.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data, not in the `small-icu` or ICU-disabled tables.
Sources: util.md:1986-1991, util.md:2023-2038

## na-16
Answer: When `size` is less than `Buffer.poolSize >>> 1` (half the pool size, so 4 KiB by default). The default `Buffer.poolSize` is `8192` bytes and can be modified. The docs disagree on the exact boundary: some passages say "less than" half, others "less than or equal to" half.
Sources: buffer.md:826-838, buffer.md:868-870, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated, and its callback is non-standard (a single boolean, no `err`).
Sources: fs.md:2728-2758

## na-19
Answer: From the CLI, `os.availableParallelism() - 1` files (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` API differs: its `concurrency` defaults to `false`, meaning one file at a time.
Sources: cli.md:2274-2286, test.md:449-467, test.md:1271-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. The search found no mention of GraphQL or MongoDB anywhere in the indexed documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The search found no mention of Kubernetes or PostgreSQL anywhere in the indexed documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give the type (integer) and the behaviour at the threshold (the connection is closed, or in cluster mode routed to another worker by default), and say that since v21.0.0 `0` drops all incoming connections, but they state no default.
Sources: net.md:601-621, net.md:307-309

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` implementation, plus an `http` server `'upgrade'` example that writes a `101` handshake response and echoes raw socket data; they do not describe a WebSocket server API or a full server implementation.
Sources: http.md:716-808, http.md:4229-4236, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` section documents a header size limit (`maxHeaderSize`, 16 KiB by default), but I found no request body size limit or default.
Sources: http.md:3517-3520, http.md:3541-3556, http.md:1430-1443