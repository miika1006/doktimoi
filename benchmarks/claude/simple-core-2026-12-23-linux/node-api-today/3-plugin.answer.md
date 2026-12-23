## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. If you add more, the emitter still accepts them but prints a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. That property must be a positive number or a RangeError is thrown, and it also affects emitters created before the change. `setMaxListeners` takes precedence over it.
Sources: events.md:1156-1172

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-245

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:1919; http.md:3548-3552; https.md:231

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or override it per server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764; cli.md:1594-1606; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may specify only one of `cost` and `N`. It is also an error if approximately `128 * N * r > maxmem`, where `maxmem` defaults to 32 MiB.
Sources: crypto.md:5155-5167; crypto.md:5242-5244

## na-07
Answer: Exit code 9 (Invalid Argument). It means an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: By default the primary process accepts new connections and hands them to workers round-robin, with some built-in logic to avoid overloading a worker. It is not the same on every OS: round-robin is the default everywhere except Windows. The other method is that the primary creates the listen socket and sends it to workers, which accept connections directly. That method can end up badly unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` no error is thrown.
Sources: util.md:1509-1512; errors.md:2426-2427

## na-11
Answer: `'ax'` opens for appending like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag may not work on network file systems.
Sources: fs.md:8283-8295; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21. If you set the port to the scheme's default, it becomes the empty string.
Sources: url.md:381-398

## na-15
Answer: It resolves to `'iso-8859-2'`. This is listed in the table of encodings supported by default with full ICU data; which encodings are available depends on the build configuration.
Sources: util.md:1979-1991

## na-16
Answer: The pool is used only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). The pool size defaults to 8192 bytes. One passage in the same section says "less than or equal to half" instead, so the docs are inconsistent at the exact boundary. `Buffer.alloc()` never uses the pool.
Sources: buffer.md:826-838; buffer.md:1502

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. You also cannot pass V8 options like `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1180-1182; worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node.js callbacks.
Sources: fs.md:2754-2758; fs.md:2728; fs.md:2745-2749

## na-19
Answer: From the CLI, the default is `os.availableParallelism() - 1` test files at once, controlled by `--test-concurrency`. With isolation set to `'none'`, the flag is ignored: all files are loaded into the runner process and run with a concurrency of one. For the programmatic `run()`, `concurrency` defaults to `false`, which means one test file at a time.
Sources: cli.md:2274-2286; test.md:449-467; test.md:1271-1297

## na-20
Answer: No. `basename` compares the suffix case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-106

## na-21
Answer: NOT DOCUMENTED. The documentation never mentions GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documentation never mentions Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs give no default value. They do say that once the threshold is reached, Node.js closes the connection, or in cluster mode routes it to another worker unless `dropMaxConnection` is true. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:612-621; net.md:629-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0), and mention that `closeAllConnections()` does not destroy sockets upgraded to WebSocket. They give no server API.
Sources: http.md:4229-4236; http.md:1708-1712

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is given for `http.createServer`. What the docs cover is the header size limit (16 KiB), header count limit (2000), and timeouts; the `Content-Length` note found applies only to `ClientRequest` and `strictContentLength`.
Sources: http.md:401-435; http.md:3517-3552; http.md:3757-3764