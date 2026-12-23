## na-01
Answer: 10 listeners per event by default. It is not a hard cap. Node still lets you add more listeners, but it prints a trace warning to stderr saying a "possible EventEmitter memory leak" was detected. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A per-emitter `setMaxListeners` takes precedence over the global default. Setting the default to a value that is not a positive number throws a `RangeError`.
Sources: events.md:1150-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS sets the actual queue length through sysctl settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: 5000 ms (5 seconds) by default (`server.keepAliveTimeout`, or the `keepAliveTimeout` option of `http.createServer`). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:1913-1919; http.md:3548-3552; https.md:225-231

## na-05
Answer: 16 KiB (16384 bytes) by default. It can be set with the `--max-http-header-size` CLI option, or with the `maxHeaderSize` option per server or per request. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3556; http.md:3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. Related limit: it is an error when 128 * N * r is larger than `maxmem` (default 32 * 1024 * 1024).
Sources: crypto.md:5158-5167

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: 65536 bytes (64 KiB) by default. Object mode is different: its default is 16 (objects). You can change these defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3456-3468; stream.md:3470-3481

## na-09
Answer: Round-robin is the default on every platform except Windows. The primary process listens on the port, accepts new connections and hands them out to the workers in turn. The other approach is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In theory that is faster, but in practice the load tends to be very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an argument that is not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2418-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for read and append. On POSIX, the exclusive flag also fails on a symlink, even one whose target does not exist. It may not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records, for example `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, the `port` value becomes an empty string.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported with full ICU data, and supported encodings vary between Node.js build configurations.
Sources: util.md:1979-1991

## na-16
Answer: The pool is `Buffer.poolSize`, which defaults to 8192 bytes. The documents give the threshold in two slightly different ways: "less than `Buffer.poolSize >>> 1`" (half the pool size, rounded down) in one place, and "less than or equal to half `Buffer.poolSize`" in another. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1496-1502

## na-17
Answer: `--max-old-space-size` wins: when it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback is unusual: it takes only a boolean, with no `err` parameter.
Sources: fs.md:2728-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the `--test-concurrency` flag is ignored and concurrency is 1. With isolation `'none'`, all test files run in the current process. The default isolation is `'process'`.
Sources: cli.md:2274-2286; test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, even on Windows. So `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none (index-wide search found no match)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none (index-wide search found no match)

## na-23
Answer: NOT DOCUMENTED. The documents give no default value. They say what happens when connections reach the threshold: outside cluster mode the connection is closed; in cluster mode it is routed to another worker, unless `server.dropMaxConnection` is `true`. Since v21.0.0, a value of 0 drops all incoming connections, where before it was treated as Infinity.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an `'upgrade'` event example. In that example, an `http` server writes a raw 101 handshake and echoes the socket back, which is not a full WebSocket server.
Sources: http.md:4229-4236; http.md:725-767

## na-25
Answer: NOT DOCUMENTED. The documents give no default body size limit for `http.createServer`. They only document header limits: `maxHeaderSize` is 16 KiB and `maxHeadersCount` is 2000. They also say that setting `Content-Length` limits the size of a response body.
Sources: http.md:3517-3571; http.md:1818-1826; http.md:401-435