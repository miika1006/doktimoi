## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. The emitter still accepts more listeners but prints a "possible EventEmitter memory leak" warning to stderr. You can change the limit per emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting `events.defaultMaxListeners` to a non-positive value throws a `RangeError`, and `setMaxListeners` on an emitter takes precedence over it. Use `--trace-warnings` to see the warning's stack trace.
Sources: events.md:1150-1182, events.md:1194-1195

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). In object mode it is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process listens on the port, accepts connections and spreads them across the workers. It is not the same on every OS, because round-robin is the default on all platforms except Windows. The other method has the primary create the listen socket and send it to workers, which accept connections directly. That method is faster in theory but often very unbalanced in practice.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` is the same for reading and appending. The exclusive flag `x` (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8295, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`. On Windows only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both were added in v15.0.0 and v14.17.0.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. It is listed under the encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. Another passage in the docs says "less than or equal to half". The pool size defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback is unusual: it takes one boolean and no `err`. Use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once, which you can set with `--test-concurrency`. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. The suffix match is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The words GraphQL and MongoDB appear nowhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation never mentions Kubernetes or PostgreSQL. The only deployment notes are Corepack's offline workflow (run `corepack pack` while preparing a deploy image) and advice to set request timeouts when no reverse proxy is in front.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs give `server.maxConnections` as an integer but no default. They say that when the limit is reached, the connection is closed, or in cluster mode routed to another worker. Since v21.0.0, setting it to `0` drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The docs describe no built-in WebSocket server. They list only a browser-compatible `WebSocket` client (added in v22.5.0) and the `http.Server` `'upgrade'` event. That event's example writes a raw 101 "Web Socket Protocol Handshake" response and echoes the socket.
Sources: http.md:4229-4236, http.md:1637-1662, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size. They document related limits instead: `requestTimeout` (default 300000 ms) for receiving the whole request, `maxHeaderSize` (16 KiB) and `maxRequestsPerSocket` (default 0, meaning no limit).
Sources: http.md:1839-1849, http.md:3553-3556, http.md:1882-1891