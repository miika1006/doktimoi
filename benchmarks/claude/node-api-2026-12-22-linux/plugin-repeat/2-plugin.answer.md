## na-01
Answer: The default is 10 listeners for any single event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr. The warning is named `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence over `events.defaultMaxListeners`, and `defaultMaxListeners` throws a `RangeError` if the value is not a positive number.
Sources: events.md:1156-1201

## na-02
Answer: It uses 511 (not 512). The OS determines the actual length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: The default `keepAliveTimeout` is 5000 ms (5 seconds). This is how long the server waits for more incoming data after it has finished writing the last response, before it destroys the socket.
Sources: http.md:3548-3552; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size`. Yes, it changed: Node v13.13.0 raised the default from 8 KiB to 16 KiB. The `maxHeaderSize` option can override it per request.
Sources: cli.md:1594-1606; http.md:3838-3841

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can specify only one of `cost` or `N`. The other defaults are `blockSize` 8 and `parallelization` 1.
Sources: crypto.md:5242-5247 (the excerpt is under `scryptSync`); crypto.md:5172-5174

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects. You can change the defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468; stream.md:3478-3481

## na-09
Answer: By default it uses round-robin. The primary process listens on the port, accepts new connections and distributes them across the workers, with some built-in logic to avoid overloading a worker. This is not the same on every OS: round-robin (`SCHED_RR`) is the default on all platforms except Windows. Windows uses the second approach, where the primary creates the listen socket and workers accept connections directly. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:94-109; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false`, it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag `'x'` (`O_EXCL`) may not work with network file systems.
Sources: fs.md:8286-8294; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname)` (also available as `dnsPromises.resolveCaa`). It returns an array of objects such as `{critical: 0, iodef: ...}` and `{critical: 128, issue: ...}`.
Sources: dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`. This is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the shared internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:832-838; buffer.md:1502-1505; buffer.md:5478-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note also that V8 options such as `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes can change the file's state between the check and the open call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()`.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: With the CLI, `--test-concurrency` defaults to `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. In the programmatic `run()` API, `concurrency` defaults to `false`, which means one file at a time. `true` there means `availableParallelism() - 1`, and `isolation` defaults to `'process'`.
Sources: cli.md:2274-2286; test.md:1271-1298

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:96-106

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears in the docs. The only related built-ins found are general HTTP clients, `querystring` and `node:sqlite`.
Sources: querystring.md:11-20; sqlite.md:115-156; http.md:3768-3852

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears in the docs. The closest material is Corepack's offline workflow for deploy images and the built-in `node:sqlite` module.
Sources: corepack.md:90-100; sqlite.md:115-156

## na-23
Answer: NOT DOCUMENTED. The docs describe the behaviour when the threshold is reached but give no default value: outside cluster mode Node closes the connection; in cluster mode it routes the connection to another worker unless `dropMaxConnection` is `true`. They also say that since v21.0.0, setting it to `0` drops all incoming connections (it used to mean `Infinity`).
Sources: net.md:601-621; net.md:623-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a browser-compatible `WebSocket` client (added in v22.5.0) and an example that handles the HTTP `'upgrade'` event by hand. No built-in WebSocket server is documented.
Sources: http.md:4229-4236; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. No request body size limit is given. The documented related limits are header size (16 KiB), `requestTimeout` (300000 ms) and `maxRequestsPerSocket` (0, meaning no limit).
Sources: http.md:3478-3552; http.md:1839-1849; http.md:1882-1891; cli.md:1594-1606