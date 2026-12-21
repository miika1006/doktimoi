## na-01
Answer: By default you can register at most 10 listeners for a single event. It is not a hard cap. Node still adds more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If the default is set to anything other than a positive number, a `RangeError` is thrown. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`.
Sources: events.md:1150-1182

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:242-248

## na-04
Answer: 5000 ms (5 seconds), set by `keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247; crypto.md:5172-5174

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default the primary process uses round-robin: it accepts connections and spreads them across workers. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In practice that method tends to distribute load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` but fails if the path exists. `'ax+'` does the same for read-and-append.
Sources: fs.md:8286-8297

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This is listed among the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: It uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The pool size defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node callbacks.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. They only mention preparing a deploy image with `corepack pack` for offline environments.
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say only that when the threshold is reached the connection is closed (outside cluster mode) or sent to another worker (in cluster mode). Since v21.0.0, setting it to `0` drops all connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API. The docs list only a browser-compatible `WebSocket` client (added in v22.5.0) and an `'upgrade'` event example that writes a handshake by hand and echoes the socket.
Sources: http.md:4229-4236; http.md:712-808

## na-25
Answer: NOT DOCUMENTED. `http.createServer` options have no body-size limit. The related limits are `maxHeaderSize` (default 16 KiB) and `requestTimeout` (default 300000 ms).
Sources: http.md:3517-3577