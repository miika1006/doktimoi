## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but it writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`.
Sources: events.md:1018-1022, events.md:1156-1172

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1` ms.
Sources: timers.md:234-243

## na-04
Answer: The default `keepAliveTimeout` is `5000` ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3553-3556, http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. You may set only one of `cost` and `N`. It is an error when `128 * N * r > maxmem` (approximately), and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (**Invalid Argument**). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is `65536` (64 KiB). Object mode is different: there the default is `16`.
Sources: stream.md:3456-3468

## na-09
Answer: The default is round-robin: the primary process accepts new connections and hands them to the workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS, because round-robin is the default on all platforms except Windows. The other approach sends the listen socket to the workers, which then accept connections directly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an error is thrown for unknown arguments or for arguments that don't match the configured `type`. Set `strict: false` to avoid this. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1509-1515

## na-11
Answer: `'ax'`, which works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` has the octal value `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. It resolves `CAA` records and passes them to the callback as `records`, an array of objects.
Sources: dns.md:437, dns.md:592-611

## na-14
Answer: 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down. The same passage also says "less than or equal to half". `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to `8192` bytes, and you can change it.
Sources: buffer.md:826-838, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. The recommended approach is to open, read or write the file directly and handle the error if it does not exist. The callback is also inconsistent with other Node callbacks (it takes one boolean and no `err`), which is one reason `fs.access()` is recommended instead.
Sources: fs.md:2745-2758

## na-19
Answer: By default the test runner CLI runs up to `os.availableParallelism() - 1` test files at once. Yes, turning isolation off changes this: if `--experimental-test-isolation` is `'none'`, the concurrency flag is ignored and concurrency is one. The default isolation is `'process'`, where each file runs in its own child process. With `'none'`, all files run in the current process.
Sources: cli.md:2283-2286, test.md:1294-1297

## na-20
Answer: No. Windows usually treats file extensions case-insensitively, but `basename` compares the suffix case-sensitively. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB returned no matches in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL returned no matches in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation only says that once the number of connections reaches `server.maxConnections`, the server drops new connections and emits `'drop'`; it gives no default value.
Sources: net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The documentation describes a global browser-compatible `WebSocket`, which is stable and can be disabled with `--no-experimental-websocket`, and it does not describe a server. It also has an `http` `'upgrade'` example that writes a "101 Web Socket Protocol Handshake" response and echoes the socket back, but that is not a full WebSocket server.
Sources: globals.md:1150-1168, http.md:706-759

## na-25
Answer: NOT DOCUMENTED. I found no default request-body size limit for `http.createServer`. The options covered include `maxHeaderSize` (default 16384) and `requestTimeout` (default `300000` ms), and the only body-size text is about setting `Content-Length` to limit the response body.
Sources: http.md:3535-3564, http.md:429