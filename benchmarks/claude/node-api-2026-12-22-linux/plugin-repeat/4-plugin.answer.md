## na-01
Answer: By default, an EventEmitter allows 10 listeners for any single event. It is not a hard cap. You can add more listeners, but Node prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners(n)` takes precedence over `events.defaultMaxListeners`. Setting `defaultMaxListeners` to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: The `backlog` default is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer.
Sources: timers.md:242-248

## na-04
Answer: The `keepAliveTimeout` default is 5000 ms. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3545-3552

## na-05
Answer: The default is 16 KiB. You can change it with `--max-http-header-size`, or with the `maxHeaderSize` option for servers and client requests. It did change: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764

## na-06
Answer: `cost` (N) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5244 (documented under `crypto.scryptSync`, the sync version; the async `crypto.scrypt` section is at crypto.md:5155-5174)

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3481

## na-09
Answer: The default is round-robin: the primary process accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. It is not the same everywhere: round-robin is the default on all platforms except Windows. The other method is for the primary to share the listen socket so workers accept connections directly. In theory that is faster, but in practice the load is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` is the same for reading and appending.
Sources: fs.md:8286-8297

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed in the table for builds with full ICU data.
Sources: util.md:1986-1993

## na-16
Answer: `Buffer.allocUnsafe()` slices from the shared pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down; 4 KiB with the default). The `Buffer.alloc` comparison passage on the same page says "less than or equal to half". `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:855-870; buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1187

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. The docs say to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2782

## na-19
Answer: By default, the test runner runs up to `os.availableParallelism() - 1` test files at the same time (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1. Isolation defaults to `'process'`.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`. This holds even though Windows itself usually treats file names as case-insensitive.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB anywhere.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL anywhere.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs describe `server.maxConnections` as an integer threshold: when it is reached, the connection is closed, or in cluster mode it is routed to another worker unless `dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all connections (before that, 0 meant `Infinity`). No default value is given.
Sources: net.md:612-621; net.md:629-631; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The docs describe only a browser-compatible `WebSocket` global (added v22.5.0) and an `http` `'upgrade'` example that writes a raw 101 handshake. They do not describe a built-in WebSocket server API.
Sources: http.md:4229-4236; http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options do not list a request-body size limit. The docs only document header-size limits (`maxHeaderSize`, 16 KiB by default) and timeouts.
Sources: http.md:3517-3577; http.md:3757-3764