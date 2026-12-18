## na-01
Answer: By default you can register up to 10 listeners for a single event. Above that, Node prints a "possible EventEmitter memory leak" trace warning to stderr; the warning's name is `MaxListenersExceededWarning`. It is not a hard cap, because extra listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The global change also affects emitters created before it, but `setMaxListeners` takes precedence over it. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:415-424

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Delays that are not integers are truncated to an integer. The default delay is 1.
Sources: timers.md:234-243

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. A value of 0 turns off the keep-alive timeout. A new value only applies to new connections.
Sources: http.md:1913-1933; http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. It is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 MiB.
Sources: crypto.md:5130-5171

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). In object mode it is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3481

## na-09
Answer: The default is round-robin (`SCHED_RR`): the primary process accepts connections and hands them to workers in turn. It is not the same everywhere: Windows does not use round-robin by default, and leaves distribution to the OS (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). It is fixed once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-105; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both return certification authority authorization (CAA) records.
Sources: dns.md:611-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe` uses the shared pool when `size` is no more than half of `Buffer.poolSize`. One passage says "less than `Buffer.poolSize >>> 1`", so the docs are not consistent on the exact boundary. The pool is 8192 bytes by default, and you can change that value. `Buffer.alloc` and `allocUnsafeSlow` never use the pool.
Sources: buffer.md:826-838; buffer.md:5479-5483; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You can't pass it through the Worker's `execArgv`, because V8 options are not supported there.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: Checking first creates a race condition: another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback gets only a boolean instead of following the usual `err`-first pattern.
Sources: fs.md:2728-2758

## na-19
Answer: By default the runner runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. The suffix is compared case-sensitively: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:97-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (searched for graphql and mongodb across the whole index)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none (searched for kubernetes and postgresql across the whole index)

## na-23
Answer: NOT DOCUMENTED. The docs list `server.maxConnections` as an integer but give no default. When the limit is reached, connections are closed, or routed to another worker in cluster mode. Since v21.0.0, setting it to 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs only describe `WebSocket` as a browser-compatible implementation (a stable global that `--no-experimental-websocket` turns off). The only server-side example is the http `'upgrade'` event, which writes a 101 handshake by hand and echoes the raw socket. That is not a WebSocket server API.
Sources: globals.md:1165-1168; http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The docs give no default request body size limit for `http.createServer`. They do document related limits, such as `maxHeaderSize` (16 KiB) and `server.maxRequestsPerSocket` (0, meaning no limit).
Sources: http.md:3517-3559; http.md:1882-1891