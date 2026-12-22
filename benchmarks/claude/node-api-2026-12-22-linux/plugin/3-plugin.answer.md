## na-01
Answer: By default you can register up to 10 listeners for a single event. This is not a hard limit. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning is a `MaxListenersExceededWarning` with `emitter`, `type` and `count` properties. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over the global value. If the value is not a positive number, a `RangeError` is thrown.
Sources: events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:415-425

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). After the last response is written, the server waits that long for more incoming data before it destroys the socket. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; http.md:3553-3556; cli.md:1606

## na-06
Answer: `cost` must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244 (scryptSync options); crypto.md:5155-5174

## na-07
Answer: Exit code 9, "Invalid Argument". It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. It is not the same everywhere: round-robin is the default on all platforms except Windows. The other approach has the primary create the listen socket and send it to the workers, which then accept connections directly. In practice that approach tends to distribute load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` opens for appending like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2256-2262

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve `CAA` records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `port` becomes the empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1988-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The allocUnsafe section also words this as "less than or equal to half" `Buffer.poolSize`. `Buffer.alloc()` never uses the pool. The pool's default size was not in the passages I read.
Sources: buffer.md:826-838

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1175-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated, and its callback breaks the usual error-first convention because it only receives a boolean.
Sources: fs.md:2728; fs.md:2745-2758

## na-19
Answer: By default, concurrency is `os.availableParallelism() - 1` (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1, and all test files run in the current process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. The suffix match is case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB.
Sources: none (searched the whole index; no matches)

## na-22
Answer: NOT DOCUMENTED. The documents never mention Kubernetes or PostgreSQL.
Sources: none (searched the whole index; no matches)

## na-23
Answer: NOT DOCUMENTED. The docs give the type (integer) and the behaviour but no default. When the limit is reached, connections are closed, or in cluster mode routed to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-631

## na-24
Answer: NOT DOCUMENTED. The docs describe a browser-compatible `WebSocket` client (added in v22.5.0). They also show an example that handles the `'upgrade'` event on an `http` server by writing a 101 handshake and echoing the socket, but they describe no built-in WebSocket server.
Sources: http.md:4229-4236; http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The `http` docs give header limits (16 KiB) and say to use the `Content-Length` header to limit response body size, but they state no default limit on request body size.
Sources: http.md:401-435; http.md:3517-3559