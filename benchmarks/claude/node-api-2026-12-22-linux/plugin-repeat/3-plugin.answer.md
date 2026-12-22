## na-01
Answer: By default, an event can have up to 10 listeners. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. If `defaultMaxListeners` is set to something that is not a positive number, a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1150-1189; process.md:628-638; process.md:685-687

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through its settings, such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. A delay that is not a whole number is truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:1919; http.md:3545-3552; https.md:231

## na-05
Answer: The default limit is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or client request with the `maxHeaderSize` option. It did change: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; cli.md:1606; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can specify only one of `cost` and `N`. There is also a memory limit: it is an error if about 128 × N × r is larger than `maxmem`, which defaults to 32 × 1024 × 1024.
Sources: crypto.md:5155-5168; crypto.md:5242-5244

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 (64 KiB). Object mode differs: its default is 16 objects. You can change these defaults with `stream.setDefaultHighWaterMark(objectMode, value)`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: The default is round-robin. The primary process listens on the port, accepts connections and hands them to workers in turn, with built-in safeguards against overloading one worker. This default applies on every platform except Windows. The other approach is for the primary to send the listen socket to the workers, which then accept connections directly. In theory that is faster, but in practice the load is often very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case `util.parseArgs` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION` when it sees an argument not configured in `options`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: The `'ax'` flag opens the file for appending but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (O_EXCL) might not work on network file systems.
Sources: fs.md:8283-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner). On Windows, only the write permission can be changed, and owner, group and others are not distinguished.
Sources: fs.md:2254-2257; fs.md:2294-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA records, for example `[{critical: 0, iodef: 'mailto:pki@example.com'}, {critical: 128, issue: 'pki.example.com'}]`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, `url.port` becomes the empty string `''`.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`, which is listed among the encodings supported by default with full ICU data. Which encodings are available depends on the Node.js build configuration.
Sources: util.md:1979-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1`, i.e. half the pool size rounded down. The default `Buffer.poolSize` is 8192 bytes. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1180-1187; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write call. The recommended approach is to open, read or write the file directly and handle the error if it does not exist. Separately, `fs.exists()` is deprecated in favour of `fs.stat()` or `fs.access()`, and its callback does not follow the usual err-first convention.
Sources: fs.md:2754-2758; fs.md:2728; fs.md:2745-2749

## na-19
Answer: By default, concurrency is `os.availableParallelism() - 1`, and `--test-concurrency` sets the limit. Yes, it changes with isolation: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one, with all test files running in the current process. The default isolation is `'process'`, where each file runs in its own child process.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. `basename` matches the suffix case-sensitively, even on Windows. So `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documentation does not mention GraphQL or MongoDB at all.
Sources: none (search across the corpus for graphql and mongodb found nothing)

## na-22
Answer: NOT DOCUMENTED. The documentation does not mention Kubernetes or PostgreSQL at all.
Sources: none (search across the corpus for kubernetes and postgresql found nothing)

## na-23
Answer: NOT DOCUMENTED. The docs give the type (integer) and what happens when the threshold is reached: outside cluster mode the connection is closed, and in cluster mode it is routed to another worker unless `dropMaxConnection` is true. They also say that since v21.0.0 a value of `0` drops all connections (it used to mean Infinity), but they state no default value.
Sources: net.md:601-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client global (added in v22.5.0), and note that `server.closeAllConnections()` does not destroy sockets upgraded to WebSocket. They do not explain how to build a WebSocket server.
Sources: http.md:4229-4236; http.md:1708-1716

## na-25
Answer: NOT DOCUMENTED. The docs give header limits (`maxHeaderSize` of 16 KiB, `maxHeadersCount` of 2000) and say that setting `Content-Length` limits the response body size, but they state no default maximum request body size for `http.createServer`.
Sources: http.md:3517-3577; http.md:1824-1826; http.md:401-435