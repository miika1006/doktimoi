## na-01
Answer: By default an EventEmitter prints a warning once more than 10 listeners are added for a single event. This is not a hard cap: the emitter still accepts more listeners, but writes a "possible EventEmitter memory leak" trace warning to stderr (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:409-426

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the server finishes writing the last response; then the socket is destroyed. New data arriving before then resets the regular `server.timeout`. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: 16 KiB (16384 bytes), set by `--max-http-header-size` or per server/request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` or `N`.
Sources: crypto.md:5159-5165, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was specified, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode differs: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: By default it uses round-robin: the primary process listens on the port, accepts new connections and distributes them across the workers, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other approach has the primary create the listen socket and send it to workers, which then accept connections directly. In practice that approach tends to distribute connections very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, unknown arguments do not cause an error. `allowPositionals` defaults to `false` when strict and `true` otherwise.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work with network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, ...]`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port 21. Setting the port to the scheme's default makes `url.port` the empty string.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is one of its aliases, listed under encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` slices from the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down; 4 KiB with the default). `Buffer.poolSize` defaults to 8192 bytes and can be changed. One passage states the condition as "less than or equal to half", but the sections defining the rule say "less than". `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:856-866, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition: another process may change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is inconsistent with other Node.js callbacks because it has only one boolean parameter.
Sources: fs.md:2728, fs.md:2745-2758

## na-19
Answer: By default the test runner CLI runs up to `os.availableParallelism() - 1` test files at once (set with `--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB. Searches only matched unrelated material such as URL query strings and the `querystring` module.
Sources: url.md:1514-1522, querystring.md:36

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The nearest material is Corepack's offline workflow for deploy images and an HTTP note about deploying without a reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` section gives the type ({integer}) and what happens when the limit is reached (the connection is closed outside cluster mode, or routed to another worker in cluster mode), but no default value.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The only built-in `WebSocket` documented is a browser-compatible implementation, and no server is described. The HTTP `'upgrade'` example only writes a manual 101 handshake and echoes the socket, and HTTP/2 has an Extended CONNECT (`enableConnectProtocol`) setting that can bootstrap protocols such as WebSockets.
Sources: http.md:4229-4236, http.md:716-767, http2.md:3731-3763

## na-25
Answer: NOT DOCUMENTED. `http.createServer` options list no default request-body size limit. The related limits documented are `maxHeaderSize` (16 KiB for headers), `requestTimeout` (300000 ms for the whole request) and `headersTimeout` (60000 ms).
Sources: http.md:3478-3600, http.md:1839-1849