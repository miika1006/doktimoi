## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap: the emitter still lets you add more listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1150-1189

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds) of inactivity after the last response is written, after which the socket is destroyed. New incoming data resets the regular inactivity timeout (`server.timeout`). A value of `0` disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB, configurable with `--max-http-header-size` or the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. Only one of `cost` and `N` may be specified.
Sources: crypto.md:5150-5162, crypto.md:5242-5247

## na-07
Answer: Exit code `9` (Invalid Argument) means either an unknown option was given, or an option that requires a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode differs: its default is `16` objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on all operating systems except Windows. On Windows, distribution is left to the OS (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `'x'` may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)` returns CAA records; the promise form is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21 for `"ftp"`. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-405

## na-15
Answer: `'latin2'` is an alias of `'iso-8859-2'`. This table lists the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.poolSize` defaults to `8192` bytes and can be changed. `allocUnsafe` (as well as `Buffer.from(array/string)` and `Buffer.concat()`) uses the pool only for sizes below half the pool size. The two passages disagree on the exact cut-off: one says "`size` is less than `Buffer.poolSize >>> 1`", and the other says "less than or equal to half `Buffer.poolSize`". `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an inconsistent signature (a single boolean, no `err`).
Sources: fs.md:2728-2749, fs.md:2754-2782

## na-19
Answer: With the CLI, concurrency defaults to `os.availableParallelism() - 1` test files. If `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is one. For the programmatic `run()`, `concurrency` defaults to `false` (one file at a time).
Sources: cli.md:2283-2286, test.md:1271-1281

## na-20
Answer: No. `basename` matches the suffix case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs only say it is an integer. When the limit is reached, Node closes the connection, or in cluster mode routes it to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of `0` drops all incoming connections instead of meaning `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only say there is a browser-compatible `WebSocket` (client) global, added in v22.5.0. The closest thing is the `'upgrade'` event example, which writes a raw `101` handshake on the socket and echoes data back. That is not a full WebSocket server.
Sources: http.md:4229-4236, http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The docs give no default request-body size limit for `http.createServer`; they document only limits such as header size (16 KiB), `maxHeadersCount` (2000) and `maxRequestsPerSocket`.
Sources: http.md:3517-3559, http.md:3749-3764, http.md:1072-1074, http.md:1882-1891