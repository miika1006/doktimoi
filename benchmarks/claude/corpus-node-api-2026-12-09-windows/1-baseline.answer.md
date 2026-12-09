## na-01
Answer: By default, 10 listeners per event. It is not a hard cap: Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The `backlog` default is 511 (not 512). The OS sets the real queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:242-243, timers.md:275-276

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). If new data arrives before it fires, the regular inactivity timeout (`server.timeout`) is reset. A value of 0 turns the keep-alive timeout off. You can also set it with the `keepAliveTimeout` option of `http.createServer`.
Sources: http.md:1913-1932, http.md:3548-3551

## na-05
Answer: The default is 16 KiB (16384 bytes). It changed in v13.13.0, when the default went from 8 KiB to 16 KiB. You can change it with `--max-http-header-size`, or for one server or request with the `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5159-5163, crypto.md:5243-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark()` returns the default and `stream.setDefaultHighWaterMark()` changes it.
Sources: stream.md:3456-3481, stream.md:3600, stream.md:3976

## na-09
Answer: By default it uses round-robin (`cluster.SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is not the same on every OS. Round-robin is the default everywhere except Windows, where the OS handles distribution (`SCHED_NONE`). You can change the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable.
Sources: cluster.md:98-109, cluster.md:879-894

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an error is thrown for unknown arguments and for arguments that do not match the configured `type`. With `strict: false` it does not throw.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` / `resolver.resolveCaa()`. It is the same as `dns.resolve()` with the `'CAA'` record type.
Sources: dns.md:437, dns.md:592-611, dns.md:1293-1303

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:383-393

## na-15
Answer: `'iso-8859-2'`. It is listed among the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only for small sizes: less than `Buffer.poolSize >>> 1`, which is half the pool size. Another passage says "less than or equal to half". By default this is 4 KiB. `Buffer.poolSize` defaults to 8192 bytes (8 KiB). `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file's state between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist.
Sources: fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). With isolation turned off (`--experimental-test-isolation=none`), the flag is ignored and concurrency is 1. All files are loaded into the runner process and the top-level tests run one at a time.
Sources: cli.md:2274-2286, test.md:449-465

## na-20
Answer: No. `basename` treats the suffix as case-sensitive: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, even though Windows treats both names as the same file.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB.
Sources: none (searched all of docs/ for "GraphQL" and "MongoDB")

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL. The only built-in database module documented is `node:sqlite`.
Sources: none (searched all of docs/ for "Kubernetes" and "PostgreSQL")

## na-23
Answer: NOT DOCUMENTED. The documentation gives no default value. It only says that once the connection count reaches `server.maxConnections`, Node closes new connections, or in cluster mode routes them to another worker. Since v21.0.0, a value of 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The built-in `WebSocket` is a browser-compatible client: stable since v22.4.0, and you can turn it off with `--no-experimental-websocket`. The only server-side material is the `http` `'upgrade'` event example, where the server writes a raw "101 Web Socket Protocol Handshake" response and echoes data back on the socket. It is not a full WebSocket server.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:720-743

## na-25
Answer: NOT DOCUMENTED. The documentation names no default request body size limit for `http.createServer`. The only documented size limit is for headers: `maxHeaderSize`, default 16384 bytes (16 KiB).
Sources: http.md:3548-3556, http.md:3749-3764