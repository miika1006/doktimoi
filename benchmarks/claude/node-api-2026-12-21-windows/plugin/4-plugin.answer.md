## na-01
Answer: An EventEmitter prints a warning once more than 10 listeners are added for a single event. It is not a hard cap: more listeners are still added, but Node writes a "possible EventEmitter memory leak" trace warning to stderr. The warning is a `MaxListenersExceededWarning`. You can change the limit per emitter with `emitter.setMaxListeners(n)` (`Infinity` or `0` means unlimited), or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1009-1024, events.md:1150-1201

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:222-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5159-5160, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3456-3468, stream.md:3973-3976

## na-09
Answer: By default the primary process accepts connections and hands them to the workers round-robin, with some built-in logic to avoid overloading a worker. This is the default on every platform except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. The docs note that in practice this second method tends to spread the load very unevenly.
Sources: cluster.md:90-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2248-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`. Both resolve `CAA` records, for example `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:388-399

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` takes memory from the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The default `Buffer.poolSize` is 8192 bytes, and it can be changed. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, a Worker's `execArgv` does not accept V8 options such as `--max-old-space-size`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition: another process may change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback takes a single boolean instead of the usual `err` first argument.
Sources: fs.md:2728-2782

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is `'none'`, concurrency is 1 and `--test-concurrency` is ignored.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Searching the documents finds no mention of GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Searching the documents finds no mention of Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give only its type (integer) and its behaviour: at the threshold, new connections are closed outside cluster mode, or routed to another worker in cluster mode unless `dropMaxConnection` is set. Since v21.0.0, a value of `0` drops all incoming connections; before that, `0` was treated as `Infinity`.
Sources: net.md:601-631, net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The docs give no built-in way to create a WebSocket server. They do document:
- a browser-compatible `WebSocket` client (added in v22.5.0),
- the HTTP `'upgrade'` event, with an example that writes a 101 handshake by hand and echoes the socket,
- HTTP/2 extended CONNECT (`enableConnectProtocol`) for tunnelling protocols such as WebSockets.
Sources: http.md:4229-4237, http.md:706-808, http2.md:3729-3763

## na-25
Answer: NOT DOCUMENTED. Only header limits are documented: `maxHeaderSize` (16 KiB) and `maxHeadersCount` (2000). On the client side, the docs say to use the `Content-Length` header to limit the body size.
Sources: http.md:3553-3556, http.md:1818-1826, http.md:401-435