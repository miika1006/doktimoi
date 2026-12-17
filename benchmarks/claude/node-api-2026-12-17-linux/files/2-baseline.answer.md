## na-01
Answer: By default, up to 10 listeners can be registered for a single event. This is not a hard cap. Node still adds more listeners, but it prints a "possible EventEmitter memory leak" warning (a `MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global default, and a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1182, events.md:1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:418-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are cut down to an integer.
Sources: timers.md:236-243

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). A value of 0 turns the keep-alive timeout off. Changing it only affects new connections.
Sources: http.md:1913-1933

## na-05
Answer: The default is 16 KiB (`http.maxHeaderSize`). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify `cost` or `N`, but not both.
Sources: crypto.md:5155-5165 (also crypto.md:5243-5247 for scryptSync)

## na-07
Answer: Exit code 9 ("Invalid Argument"). It means an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode streams differ: their default is 16 objects. You can read the default with `stream.getDefaultHighWaterMark(objectMode)` and change it with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3470, stream.md:3595-3601

## na-09
Answer: The default is round-robin (`cluster.SCHED_RR`) on every OS except Windows. On Windows, distribution is left to the operating system (`SCHED_NONE`) until libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896

## na-10
Answer: Yes, by default. The `strict` option defaults to `true`, which throws an error on unknown arguments or on arguments that don't match the configured `type`. Set `strict: false` to allow undeclared options.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'`, which works like `'a'` (append) but fails if the path exists.
Sources: fs.md:8289

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only `S_IRUSR` and `S_IWUSR` are available.
Sources: fs.md:2257, fs.md:7960

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`, and `resolve(hostname, 'CAA')` also works.
Sources: dns.md:437, dns.md:592, dns.md:1293

## na-14
Answer: Port 21.
Sources: url.md:393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared internal pool when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). That is under 4 KiB with the default. Another passage says "less than or equal to half." The default `Buffer.poolSize` is 8192 bytes, and it can be modified. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:868, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1180-1182

## na-18
Answer: Checking first creates a race condition, because other processes can change the file's state between the check and the open, read or write. The documents recommend opening, reading or writing the file directly and handling the error if it doesn't exist. `fs.exists()` is also deprecated and has a callback signature that doesn't match other Node callbacks. `fs.access()` is recommended instead.
Sources: fs.md:2745-2758, fs.md:5538-5541

## na-19
Answer: By default, the test runner runs `os.availableParallelism() - 1` test files at once, each in its own child process. You can change this with `--test-concurrency`. If isolation is turned off (`--experimental-test-isolation=none`), the flag is ignored and concurrency is 1. All files are loaded into the runner process and their top-level tests run with a concurrency of one.
Sources: cli.md:2274-2286, test.md:447-463

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents don't mention GraphQL or MongoDB at all. The only HTTP client covered is the general-purpose `http`/`https` modules.
Sources: none (searched all docs for "GraphQL" and "MongoDB")

## na-22
Answer: NOT DOCUMENTED. The documents don't mention Kubernetes or PostgreSQL. The only built-in database module covered is `node:sqlite`.
Sources: none (searched all docs for "Kubernetes" and "PostgreSQL")

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` only as an integer with no stated default. When the limit is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client, available as a global since v22. `http.md` mentions handling protocol upgrades such as WebSocket, but no built-in WebSocket server API is documented.
Sources: globals.md:1150-1168, http.md:4229-4236, http.md:1711

## na-25
Answer: NOT DOCUMENTED. The documents give no default maximum request body size for `http.createServer`. The limits they do describe are on header size (16 KiB, `maxHeaderSize`) and on timeouts.
Sources: http.md:3548-3556, http.md:3749-3764