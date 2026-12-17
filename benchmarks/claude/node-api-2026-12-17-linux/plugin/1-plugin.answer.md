## na-01
Answer: By default an EventEmitter warns once more than 10 listeners are added for a single event. This is not a hard limit. Node still adds the extra listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak". The warning's name is `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`; `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which throws a `RangeError` if the value is not a positive number. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-430

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket. A value of 0 disables the keep-alive timeout. Changing the value only affects new connections. The https server has the same default.
Sources: http.md:1919-1933, http.md:3540-3560, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option for a server or a client request. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3540-3560, http.md:3837-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may set only one of `cost` and `N`. It is also an error when approximately `128 * N * r > maxmem`; `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5168, crypto.md:5242-5248

## na-07
Answer: Exit code `9` (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can read and change these defaults with `stream.getDefaultHighWaterMark` and `stream.setDefaultHighWaterMark`.
Sources: stream.md:3464-3468, stream.md:3478-3481

## na-09
Answer: The default is round-robin: the primary process listens on the port, accepts new connections and spreads them across the workers, with some built-in logic to avoid overloading a worker. It is not the same on every OS. Round-robin is the default on all platforms except Windows. The other method has the primary create the listen socket and send it to the workers, which then accept connections directly.
Sources: cluster.md:98-109

## na-10
Answer: Yes, by default. `strict` defaults to `true`, so unknown arguments, or arguments that don't match the configured `type`, throw `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw. `allowPositionals` defaults to `false` when strict is on and `true` otherwise.
Sources: util.md:1494-1533, errors.md:2426-2429

## na-11
Answer: `'ax'` is like `'a'` (append) but fails if the path exists. `'ax+'` does the same with read and append. The exclusive `'x'` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8309, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner). On Windows, only the write permission can be changed.
Sources: fs.md:2254-2260, fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)`. It returns an array such as `[{critical: 0, iodef: 'mailto:...'}, {critical: 128, issue: 'pki.example.com'}]`. You can also call `resolve()` with rrtype `'CAA'`.
Sources: dns.md:606-615, dns.md:1301-1307, dns.md:1194-1199

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes `''`.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. This table is for full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, that is, less than half the pool size. In the `Buffer.alloc` comparison the documents say "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes and can be modified. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Likewise, `--max-semi-space-size` overrides `maxYoungGenerationSizeMb`.
Sources: worker_threads.md:1175-1186

## na-18
Answer: It introduces a race condition, because other processes may change the file's state between the two calls. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an inconsistent signature: one boolean and no `err` parameter.
Sources: fs.md:2728-2749, fs.md:2754-2759

## na-19
Answer: The CLI's `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. The programmatic `run()` option `concurrency` defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens when the `server.maxConnections` threshold is reached but give no default value. Outside cluster mode the connection is closed. In cluster mode it is routed to another worker unless `dropMaxConnection` is `true`.
Sources: net.md:612-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents only list a browser-compatible `WebSocket` implementation in http and an `'upgrade'` event example. In that example the server answers with a 101 handshake and echoes data back on the raw socket, but it is not a WebSocket server.
Sources: http.md:4236, http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` documents give header size limits (`maxHeaderSize`, default 16 KiB) and timeouts, but no default limit on request body size.
Sources: http.md:3517-3560, http.md:401-435