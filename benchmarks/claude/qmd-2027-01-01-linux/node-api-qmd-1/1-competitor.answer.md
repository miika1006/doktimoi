## na-01
Answer: By default an event can have 10 listeners (`events.defaultMaxListeners`). This is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak" (`MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence over the global default. You can change it for all emitters with `events.defaultMaxListeners`, including emitters created before the change. That value must be a positive number, or a `RangeError` is thrown.
Sources: events.md:1155-1172; events.md:639-649; process.md:632-638

## na-02
Answer: The default `backlog` is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:404-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:222-243

## na-04
Answer: `server.keepAliveTimeout` defaults to `5000` ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of `0` disables the keep-alive timeout, which behaves like Node.js before 8.0.0. Changing it only affects new connections.
Sources: http.md:1913-1933; http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can set it with `--max-http-header-size`, or override it for each server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1596-1606; http.md:3749-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. Only one of `cost` and `N` may be given. It is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is `65536` bytes (64 KiB). Object mode differs: its default is `16` objects. You can read the defaults with `stream.getDefaultHighWaterMark(objectMode)` and change them with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3456-3479

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and hands them out to the workers in turn, with some logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. The other method (`SCHED_NONE`) has the primary create the listen socket and lets workers accept connections directly, leaving distribution to the OS. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:98-115; cluster.md:879-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an error is thrown for unknown arguments or for arguments that don't match the configured `type`. Setting `strict: false` turns this off.
Sources: util.md:1509-1512; errors.md:2398-2401

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading plus appending.
Sources: fs.md:8286-8294

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2256-2258

## na-13
Answer: `dns.resolveCaa()` (also available as `resolver.resolveCaa()`). It returns CA authorization records (rrtype `'CAA'`).
Sources: dns.md:430-439; dns.md:124

## na-14
Answer: Port 21. When the port is an empty string, `ftp` uses 21. Setting the port to a scheme's default turns it into the empty string.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'` (`'latin2'` is one of its aliases, listed with full ICU data).
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` (along with `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) uses the pre-allocated pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. A later passage says "less than or equal to half" the pool size. `Buffer.alloc()` never uses the pool. `Buffer.poolSize` defaults to `8192` bytes and can be changed.
Sources: buffer.md:826-838; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins: if that command-line flag is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. You should open, read or write the file directly and handle the error if it doesn't exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node.js callbacks.
Sources: fs.md:2728-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, that changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is one.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` compares the extension case-sensitively even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, while `path.win32.basename('C:\\foo.html', '.html')` returns `'foo'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. Searches for GraphQL and MongoDB found nothing in the documentation. The only built-in database module that came up was `node:sqlite`, for SQLite databases.
Sources: sqlite.md:14

## na-22
Answer: NOT DOCUMENTED. Searches for Kubernetes and PostgreSQL found nothing in the documentation. The only built-in database module found is `node:sqlite`, for SQLite.
Sources: sqlite.md:14

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They say that when the threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all incoming connections (before that, `0` meant `Infinity`).
Sources: net.md:601-621; net.md:306-309

## na-24
Answer: NOT DOCUMENTED. The docs describe a browser-compatible global `WebSocket` client (stable, can be disabled with `--no-experimental-websocket`). The nearest thing to a server is an `http` `'upgrade'` event example, which writes a raw 101 handshake and echoes the socket; it is not a WebSocket server API.
Sources: globals.md:1150-1168; http.md:716-743

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no request body size limit. They document header limits (`maxHeaderSize`, default 16384) and timeouts: `headersTimeout` 60000, `requestTimeout` 300000, `keepAliveTimeout` 5000.
Sources: http.md:3520-3577