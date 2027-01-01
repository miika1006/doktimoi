## na-01
Answer: By default an `EventEmitter` prints a warning once more than `10` listeners are added for one event (the `MaxListenersExceededWarning`, a possible memory leak). It is not a hard cap. It is a default meant to help find memory leaks. You can change it per instance with `emitter.setMaxListeners(n)` or globally with `events.defaultMaxListeners`. Setting it to `Infinity` (or `0`) allows unlimited listeners.
Sources: events.md:1012-1024; events.md:641-651; process.md:632-638

## na-02
Answer: The `backlog` defaults to 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:416-423

## na-03
Answer: If `delay` is larger than `2147483647` or less than `1`, it is set to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:222-247

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`). The timer counts inactivity after the last response has been written, and the socket is destroyed when it expires. New data resets the regular `server.timeout`. A value of `0` disables the keep-alive timeout. A changed value only applies to new connections. HTTPS servers use the same default.
Sources: http.md:1913-1933; http.md:3548-3552; https.md:224-232

## na-05
Answer: 16 KiB (16384 bytes). You can set it with `--max-http-header-size`, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default was raised from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3749-3764; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is `16384`. You may set only one of `cost` and `N`. A related limit: it is an error when approximately `128 * N * r > maxmem`, and `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5130-5172

## na-07
Answer: Exit code `9` (**Invalid Argument**). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4323-4357

## na-08
Answer: The default highWaterMark is `65536` (64 KiB). Object mode differs: its default is `16` (objects). You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3460-3470

## na-09
Answer: By default it uses round-robin: the primary process listens on the port, accepts new connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. This is the default on every platform except Windows. The other approach is for the primary to create the listen socket and send it to workers, which then accept connections directly. In practice that approach tends to be very unbalanced.
Sources: cluster.md:90-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an error is thrown when unknown arguments are found or when arguments don't match the configured `type`. Set `strict: false` to avoid this. `allowPositionals` defaults to `false` when `strict` is `true`, and to `true` otherwise.
Sources: util.md:1495-1516; errors.md:2397-2402

## na-11
Answer: `'ax'`. It works like `'a'` (open for appending) but fails if the path exists.
Sources: fs.md:8280-8289

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2256-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)` (also available as `resolver.resolveCaa()`). It uses the DNS protocol to resolve `CAA` records and returns an array of certification authority authorization records, for example `{critical: 0, iodef: ...}`.
Sources: dns.md:600-615; dns.md:124

## na-14
Answer: NOT DOCUMENTED. The URL docs only say that `ftp` is one of the WHATWG special schemes (`ftp`, `file`, `http`, `https`, `ws`, `wss`) and do not give its default port.
Sources: url.md:515-524

## na-15
Answer: `'iso-8859-2'`. `'latin2'` is listed as one of its alias labels, along with `'l2'`, `'csisolatin2'` and others.
Sources: util.md:1991

## na-16
Answer: `Buffer.allocUnsafe()` (and also `Buffer.from(array)`, `Buffer.from(string)` and `Buffer.concat()`) uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, meaning half the pool size rounded down. `Buffer.poolSize` defaults to `8192` bytes and can be modified. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-835; buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options like `--max-old-space-size` are not supported inside a Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error raised if it does not exist.
Sources: fs.md:2753-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is set to `'none'`, the `--test-concurrency` flag is ignored and concurrency is one.
Sources: cli.md:2275-2285

## na-20
Answer: No. `basename` treats the extension as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`, while `'C:\\foo.html'` with `'.html'` returns `'foo'`.
Sources: path.md:76-110

## na-21
Answer: NOT DOCUMENTED. Searches found no mention of GraphQL or MongoDB in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Searches found no mention of Kubernetes or PostgreSQL in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an {integer} and explain what happens at the threshold: the connection is closed, or in cluster mode routed to another worker unless `server.dropMaxConnection` is `true`, and a `'drop'` event is emitted. Since v21.0.0, `0` drops all connections (it used to mean `Infinity`). No default value is stated.
Sources: net.md:601-621; net.md:298-308

## na-24
Answer: NOT DOCUMENTED. The docs only cover a browser-compatible global `WebSocket` client (stable since v22.4.0, can be disabled with `--no-experimental-websocket`). They also have an `http` `'upgrade'` event example that writes a raw `101 Web Socket Protocol Handshake` and echoes the socket. There is no built-in WebSocket server API.
Sources: globals.md:1150-1169; http.md:705-742

## na-25
Answer: NOT DOCUMENTED. The HTTP docs cover header size limits (`maxHeaderSize`, 16 KiB by default) and response `Content-Length`, but they state no default limit on request body size.
Sources: http.md:3540-3556; http.md:429