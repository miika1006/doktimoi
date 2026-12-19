## na-01
Answer: By default an `EventEmitter` prints a warning once more than 10 listeners are added for a single event. This is not a hard cap. Node still adds the extra listeners, but writes a "possible EventEmitter memory leak" trace warning (`MaxListenersExceededWarning`) to stderr. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. A per-emitter `setMaxListeners` takes precedence over `defaultMaxListeners`.
Sources: events.md:1015-1024, events.md:1156-1201

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds) of inactivity after the last response is written, after which the socket is destroyed. A value of 0 disables the keep-alive timeout. A change to this value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3556

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size`. You can override it per server or per request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1608, http.md:3548-3556, http.md:3838-3841

## na-06
Answer: `cost` (alias `N`; only one of the two may be given) must be a power of two greater than one. The default is 16384.
Sources: crypto.md:5242-5247, crypto.md:5159-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin: the primary process accepts connections and hands them to the workers in turn. This is not the same everywhere, because it is the default on all platforms except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. In practice that method tends to spread load very unevenly.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an unknown argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append, creating the file if needed) but fails if the path exists. `'ax+'` is the same for read and append. The exclusive flag might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. It resolves CAA (certification authority authorization) records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21.
Sources: url.md:388-405

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases, among encodings supported by default with full ICU data.
Sources: util.md:1988-1991

## na-16
Answer: `Buffer.allocUnsafe(size)` uses the internal pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins: if it is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Also, V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1180-1189, worker_threads.md:1148-1152

## na-18
Answer: It creates a race condition, because other processes may change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated, and its callback takes a single boolean instead of the usual `err` first argument.
Sources: fs.md:2754-2760, fs.md:2728, fs.md:2734-2749

## na-19
Answer: With the CLI, concurrency defaults to `os.availableParallelism() - 1` test files. If `--experimental-test-isolation` is set to `'none'`, `--test-concurrency` is ignored and concurrency is 1. In the `run()` API, the `concurrency` option defaults to `false`, meaning one file at a time; `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1284

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB. The only built-in database module documented is SQLite (`DatabaseSync`), and query-related material covers URL query strings (`querystring`).
Sources: sqlite.md:115-169, querystring.md:1-36, url.md:1514-1522

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. They document only a built-in SQLite module, and "deploy" appears only in notes such as Corepack's offline workflow and `requestTimeout` advice.
Sources: sqlite.md:115-169, corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The documents describe `server.maxConnections` only as an integer threshold with no default. When it is reached, the connection is closed, or in cluster mode routed to another worker unless `server.dropMaxConnection` is `true`.
Sources: net.md:612-631

## na-24
Answer: NOT DOCUMENTED. The documents give no WebSocket server API. They only show an `http` server handling the `'upgrade'` event and writing a "101 Web Socket Protocol Handshake" response by hand, as an example of protocol upgrade.
Sources: http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The documents state no default limit on request body size. Related defaults they do give are a 16 KiB header-size limit (`maxHeaderSize`) and a 300000 ms `requestTimeout` for receiving the whole request.
Sources: http.md:3548-3556, http.md:1839-1849