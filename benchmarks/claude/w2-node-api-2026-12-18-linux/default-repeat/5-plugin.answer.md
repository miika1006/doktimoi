## na-01
Answer: The default is 10 listeners per event. Adding more than that makes Node print a "possible EventEmitter memory leak" trace warning to stderr. It is not a hard cap: the listeners are still added. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1173, events.md:1015-1024

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or override it per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3749-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can specify only one of `cost` and `N`.
Sources: crypto.md:5242-5247, crypto.md:5172-5174

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and spreads them across workers. It is not the same everywhere: round-robin is the default on all platforms except Windows. The other method is for the primary to create the listening socket and send it to workers, which then accept connections directly. That method tends to spread load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2427

## na-11
Answer: `'ax'`: like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append.
Sources: fs.md:8286-8295

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both return CAA (certification authority authorization) records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. Setting the port to the scheme's default makes `port` an empty string.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'` (this is listed under "Encodings supported by default (with full ICU data)").
Sources: util.md:1986-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1`, that is, half the pool size rounded down. The pool size defaults to 8192 bytes and can be changed. (A later sentence about `.fill()` says "less than or equal to half".) `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-830, buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The `--max-old-space-size` command-line argument wins: when it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Separately, V8 options such as `--max-old-space-size` are not supported in a Worker's `execArgv`.
Sources: worker_threads.md:1175-1182, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback has an unusual shape with only a boolean argument.
Sources: fs.md:2754-2758, fs.md:2728, fs.md:2745-2749

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once (`--test-concurrency`). Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is 1.
Sources: cli.md:2274-2287

## na-20
Answer: No. `basename` compares the suffix case-sensitively, even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (index-wide search for "graphql" and "mongodb" found no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL.
Sources: none (index-wide search for "kubernetes" and "postgresql" found no matches)

## na-23
Answer: NOT DOCUMENTED. The documents say that when the threshold is reached, the connection is closed (or, in cluster mode, routed to another worker unless `server.dropMaxConnection` is `true`). They also say that since v21.0.0 setting it to `0` drops all connections, where before `0` meant `Infinity`. No default value is given.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added v22.5.0). The closest material is an example that handles the HTTP `'upgrade'` event by writing a raw 101 handshake, and HTTP/2's Extended CONNECT protocol (`enableConnectProtocol`), which can carry protocols such as WebSockets. Neither is a WebSocket server API.
Sources: http.md:4229-4236, http.md:716-767, http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. For `http.createServer` the documents describe limits on header size (`maxHeaderSize`, 16 KiB) and timeouts, but no default limit on request body size.
Sources: http.md:3517-3559, http.md:401-435