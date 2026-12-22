## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. The emitter still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, but `setMaxListeners` on an instance takes precedence over it.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds). This is `server.keepAliveTimeout`, which can also be set with the `keepAliveTimeout` option of `http.createServer`. A value of 0 turns the keep-alive timeout off. A changed value only applies to new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes). It can be changed with `--max-http-header-size` or the per-server or per-request `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3559, cli.md:1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify `cost` or `N`, but not both. Also, (approximately) `128 * N * r` must not exceed `maxmem`, which defaults to 32 MiB.
Sources: crypto.md:5155-5170, crypto.md:5242-5247

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: 65536 bytes (64 KiB). Object mode streams differ: their default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin (`SCHED_RR`) on all operating systems except Windows. On Windows the default is `SCHED_NONE`, which leaves distribution to the OS. Windows will switch to round-robin once libuv can distribute IOCP handles without a large performance hit. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called, whichever comes first.
Sources: cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which is like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both return CAA records, for example `{critical, iodef/issue}`. `dns.resolve(hostname, 'CAA')` gives the same result.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:421-448

## na-14
Answer: 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: Only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size, rounded down. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()` use the same pool.
Sources: buffer.md:826-830, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1175-1185, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unusual: it gets only one boolean and no `err`. Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2737-2782

## na-19
Answer: With the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1`. If `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. For the `run()` API, `concurrency` defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`. With `isolation: 'none'`, all test files run in the current process.
Sources: cli.md:2283-2286, test.md:1271-1300

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows itself usually treats file names case-insensitively.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB. The closest built-in topics are query-string parsing (`querystring`, `URLSearchParams`) and `node:sqlite` for SQLite databases.
Sources: querystring.md:11-20, url.md:1514-1522, sqlite.md:83-84

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only built-in database module is `node:sqlite` (`DatabaseSync`, SQLite only), and deployment is only touched on by Corepack's offline "deploy image" workflow.
Sources: sqlite.md:83-84, corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The docs describe only what happens when the threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker by default. Since v21.0.0, `0` drops all connections (before that it meant Infinity). No default value is given.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs have no built-in WebSocket server API. They only show an `http.Server` handling the `'upgrade'` event, where it writes a `101 Web Socket Protocol Handshake` response by hand and pipes the socket back as an echo. That is a raw protocol-upgrade example, not a full WebSocket implementation.
Sources: http.md:716-808

## na-25
Answer: NOT DOCUMENTED. The docs do not give a default limit on request body size. Related limits that are documented: `maxHeaderSize` defaults to 16 KiB, and `server.requestTimeout` defaults to 300000 ms for receiving the whole request.
Sources: http.md:3553-3559, http.md:1839-1849