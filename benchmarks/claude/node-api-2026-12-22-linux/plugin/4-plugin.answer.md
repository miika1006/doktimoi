## na-01
Answer: By default you can register up to 10 listeners for a single event. Adding more makes Node print a "possible EventEmitter memory leak" warning (`MaxListenersExceededWarning`) to stderr. It is not a hard cap: the emitter still accepts the extra listeners. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The new default also applies to emitters created before the change, but `setMaxListeners` takes precedence over it. A value that is not a positive number throws a `RangeError`. `--trace-warnings` shows the stack trace for the warning.
Sources: events.md:1156-1201; process.md:628-638, 685-687

## na-02
Answer: If you leave out `backlog`, it defaults to 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: By default it waits 5000 ms (5 seconds), via `keepAliveTimeout`. That is how long the server waits for more incoming data after it finishes writing the last response before it destroys the socket.
Sources: http.md:1919, 3548-3552

## na-05
Answer: The default is 16384 bytes (16 KiB), set by `--max-http-header-size` or the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1606; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`. It is an error if approximately `128 * N * r > maxmem`, where `maxmem` defaults to 32 * 1024 * 1024.
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16. You can change the defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468, 3478-3481

## na-09
Answer: By default the primary process uses round-robin: it listens on the port, accepts connections and hands them to workers in turn, with some logic to avoid overloading one worker. This is the default on all platforms except Windows. The other method is that the primary creates the listen socket and sends it to workers, which accept connections directly. In theory that is fastest, but in practice the load is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'`: like `'a'` (append), but it fails if the path exists. `'ax+'` does the same for reading plus appending. On POSIX, the exclusive flag also fails on a symbolic link, even one pointing to a path that does not exist. It may not work on network file systems.
Sources: fs.md:8283-8297, 8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200`.
Sources: fs.md:2254-2264

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for promises. It resolves CAA records.
Sources: dns.md:606-615, 1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed in the table of encodings supported with full ICU data.
Sources: util.md:1988-1993

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, 1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, 1175-1182

## na-18
Answer: It creates a race condition: other processes may change the file's state between the check and the open/read/write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated: use `fs.stat()` or `fs.access()` instead. Its callback is also inconsistent with other Node callbacks because it takes no `err` parameter.
Sources: fs.md:2728, 2745-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, isolation changes it: with `--experimental-test-isolation` set to `'none'`, the concurrency flag is ignored and concurrency is 1.
Sources: cli.md:2283-2286

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This is despite Windows usually treating file names as case-insensitive.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none (searched the index: no matches for graphql or mongodb)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none (searched the index: no matches for kubernetes or postgresql)

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They say only that when the `maxConnections` threshold is reached, Node closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0, a value of 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` client (added in v22.5.0). The closest server-side material is an `http` `'upgrade'` event example that writes a raw upgrade handshake on the socket. They do not describe a built-in WebSocket server.
Sources: http.md:4236; http.md:769-808; http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options include no request body size limit. The related limits documented are `maxHeaderSize` (16384 bytes), `requestTimeout` (300000 ms) and `headersTimeout` (60000 ms).
Sources: http.md:3517-3577