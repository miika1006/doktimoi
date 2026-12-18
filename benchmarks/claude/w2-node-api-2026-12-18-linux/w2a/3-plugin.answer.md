## na-01
Answer: By default you can register up to 10 listeners for a single event. It is not a hard cap. The EventEmitter still lets you add more, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If that value is not a positive number, a RangeError is thrown. `setMaxListeners` takes precedence over the global default. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1150-1195

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: It waits 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, also the `keepAliveTimeout` option of `http.createServer`). A value of 0 turns the keep-alive timeout off. A change only applies to new connections, not existing ones.
Sources: http.md:1913-1933; http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option or the per-server/per-request `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; http.md:3553-3556; cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give only one of `cost` and `N`.
Sources: crypto.md:5242-5247 (the scryptSync options; the scrypt section is at crypto.md:5130 onward)

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 (objects).
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and spreads them across the workers. It is not the same everywhere: round-robin is the default on all operating systems except Windows. Windows will switch to it once libuv can distribute IOCP handles efficiently. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-105; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2427

## na-11
Answer: `'ax'`, which works like `'a'` but fails if the path exists. `'ax+'` is the same but also opens for reading.
Sources: fs.md:8289-8294; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records for the hostname.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-396

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.alloc` never uses the pool. `Buffer.poolSize` defaults to 8192 bytes and can be changed.
Sources: buffer.md:832-838; buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins over the Worker's `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the two calls. Open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated; use `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: The test runner CLI runs `os.availableParallelism() - 1` test files at once by default (`--test-concurrency`). If `--experimental-test-isolation` is set to `'none'`, that flag is ignored and concurrency is 1. The programmatic `run()` API is different: its `concurrency` option defaults to `false`, which means one file at a time.
Sources: cli.md:2283-2286; test.md:1271-1280

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-107

## na-21
Answer: NOT DOCUMENTED. A search for GraphQL and MongoDB found no matches in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. A search for Kubernetes and PostgreSQL found no matches in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation describes `server.maxConnections` as an integer threshold but gives no default. When the limit is reached, Node closes the connection outside cluster mode. In cluster mode it routes the connection to another worker, unless `server.dropMaxConnection` is `true`.
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The documentation only covers a browser-compatible `WebSocket` client (added in v22.5.0). It also has an example that handles the HTTP `'upgrade'` event by writing a 101 handshake and echoing the raw socket, and it mentions the HTTP/2 extended CONNECT protocol for tunnels such as WebSockets. There is no built-in WebSocket server API.
Sources: http.md:4229-4237; http.md:712-767; http2.md:3731-3742

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is documented. Related defaults that are documented: headers are limited to 16 KiB (`maxHeaderSize`), and `maxRequestsPerSocket` defaults to 0 (no limit).
Sources: http.md:3553-3556; http.md:1882-1891