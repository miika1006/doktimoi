## na-01
Answer: By default, up to `10` listeners for any single event; adding more prints a warning. It is not a hard limit: extra listeners are still added, but a "possible EventEmitter memory leak" trace warning goes to stderr. Change it per emitter with `emitter.setMaxListeners(n)` (`0` or `Infinity` means unlimited), or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 (not 512). The actual queue length is determined by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1` (millisecond). Non-integer delays are truncated to an integer.
Sources: timers.md:234-248

## na-04
Answer: `5000` ms (5 seconds) of inactivity after the last response has been written, after which the socket is destroyed (`server.keepAliveTimeout`). A value of `0` disables the keep-alive timeout. Changing the value affects only new connections.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). Yes, it changed: v13.13.0 raised the default from 8 KiB to 16 KiB. It is configurable with `--max-http-header-size`, or per server or client request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; only one of the two may be specified) must be a power of two greater than one. The default is `16384`. It is also an error when (approximately) `128 * N * r > maxmem`, where `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9`, "Invalid Argument": either an unknown option was specified, or an option requiring a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: `65536` bytes (64 KiB). Yes, object mode differs: its default is `16`.
Sources: stream.md:3464-3468, stream.md:3597-3601

## na-09
Answer: Round-robin (`cluster.SCHED_RR`): the primary process listens, accepts connections and distributes them across the workers, with some built-in smarts to avoid overloading a worker. This is the default on every OS except Windows. The alternative, `SCHED_NONE`, leaves distribution to the operating system. The policy can be set through `cluster.schedulingPolicy` (before the first worker is spawned or `.setupPrimary()` is called) or `NODE_CLUSTER_SCHED_POLICY` (`'rr'` or `'none'`).
Sources: cluster.md:98-105, cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, no error is thrown for unknown arguments.
Sources: util.md:1509-1512, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `'x'` might not work with network file systems.
Sources: fs.md:8281-8300, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`, write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, which passes an array of certification authority authorization (`CAA`) records to the callback. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1293-1307

## na-14
Answer: Port 21. Setting a URL's port to its protocol's default makes the `port` value an empty string (`''`).
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`; `'latin2'` is one of its aliases. It is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: When `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down), which is 4 KiB with the default pool. The default `Buffer.poolSize` is `8192` bytes, and it can be modified. The documentation is inconsistent at the boundary: other passages say "less than or equal to half" of `Buffer.poolSize`.
Sources: buffer.md:826-838, buffer.md:867-872, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: The command-line `--max-old-space-size` wins: if set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error raised if it does not exist. `fs.exists()` is also deprecated, and its callback takes a single boolean rather than the usual `err` first parameter.
Sources: fs.md:2728, fs.md:2746-2758

## na-19
Answer: With the test runner CLI, the default is `os.availableParallelism() - 1` test files (`--test-concurrency`). Yes, it changes: with `--experimental-test-isolation` set to `'none'`, the flag is ignored and concurrency is one. The programmatic `run()` function differs: its `concurrency` defaults to `false`, meaning one test file at a time.
Sources: cli.md:2283-2286, test.md:461-464, test.md:1273-1279

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the indexed documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the indexed documentation; the nearest deployment mention found is running `corepack pack` while preparing a deploy image.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` only as an integer with no stated default; they describe what happens when the threshold is reached, and that since v21.0.0 a value of `0` drops all incoming connections (previously it was interpreted as `Infinity`).
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs give no built-in WebSocket server or procedure for one; they mention only a browser-compatible `WebSocket` implementation, an HTTP `'upgrade'` example that writes a raw `101 Web Socket Protocol Handshake` response and echoes the socket, and HTTP/2 extended CONNECT as a possible tunnel for WebSockets.
Sources: http.md:4229-4236, http.md:712-808, http2.md:3731-3746

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options state no request body size limit; they cover only related limits such as `maxHeaderSize` (16 KiB, headers only) and `requestTimeout` (`300000` ms to receive the entire request).
Sources: http.md:3517-3577