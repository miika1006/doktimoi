## na-01
Answer: By default an EventEmitter allows 10 listeners for any single event. It is not a hard cap. More listeners can still be added, but Node prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, which takes precedence. You can change it for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown.
Sources: events.md:1150-1182

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds) of inactivity after the server finishes writing the last response. If new data arrives first, the regular `server.timeout` is reset. A value of 0 turns off the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1913-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with the `--max-http-header-size` CLI option, or per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3757-3764, http.md:3553-3556, cli.md:1594-1606

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. Only one of `cost` and `N` may be given. `maxmem` also applies: it is an error when roughly `128 * N * r > maxmem` (default `32 * 1024 * 1024`).
Sources: crypto.md:5155-5168

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default highWaterMark is 65536 bytes (64 KiB). In object mode it is 16 objects instead.
Sources: stream.md:3464-3468, stream.md:3973-3976

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers, with some logic to avoid overloading one worker. It is not the same on every OS: round-robin is the default on all platforms except Windows. The other method is for the primary to share the listen socket so workers accept connections directly. In practice that method can be very unbalanced.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and then an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, no error is thrown.
Sources: util.md:1509-1512, errors.md:2418-2429

## na-11
Answer: `'ax'`: like `'a'` (append) but it fails if the path exists. `'ax+'` does the same for read and append. The exclusive flag is `O_EXCL`. It might not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` = `0o200` (write by owner).
Sources: fs.md:2254-2257

## na-13
Answer: `resolveCaa(hostname)` (`dnsPromises.resolveCaa`, also `dns.resolveCaa`). It returns CAA records, for example `[{critical: 0, iodef: ...}, {critical: 128, issue: ...}]`.
Sources: dns.md:1293-1307, dns.md:606-615

## na-14
Answer: 21. If the port is set to the scheme's default, `port` becomes the empty string.
Sources: url.md:381-398

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down). `Buffer.poolSize` defaults to 8192 bytes, and you can change it.
Sources: buffer.md:826-830, buffer.md:1496-1505

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like this cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because other processes can change the file between the check and the `open`/`readFile`/`writeFile` call. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()` instead), and its callback takes a single boolean instead of the usual error-first parameters.
Sources: fs.md:2728-2758

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. If isolation is `'none'` (`--experimental-test-isolation=none`), `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. The suffix comparison is case-sensitive even on Windows: `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB.
Sources: none (searched the index for "GraphQL MongoDB" and found no matches)

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL. The only deploy-related text is about Corepack offline workflows and HTTP timeouts for servers deployed without a reverse proxy.
Sources: corepack.md:92-100, http.md:1839-1849

## na-23
Answer: NOT DOCUMENTED. The docs describe what happens at the threshold but give no default. Outside cluster mode the connection is closed. In cluster mode it is routed to another worker, unless `dropMaxConnection` is set. Since v21.0.0, setting it to 0 drops all connections; before that, 0 meant Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. There is no built-in WebSocket server API in the docs. The only related example handles the HTTP `'upgrade'` event and writes a raw `101 Web Socket Protocol Handshake` response, then echoes the socket back. It does not implement the WebSocket protocol.
Sources: http.md:706-808

## na-25
Answer: NOT DOCUMENTED. No default request body size limit is documented. Related limits are `maxHeaderSize` (16 KiB), `requestTimeout` (300000 ms) and `headersTimeout`.
Sources: http.md:3553-3556, http.md:1839-1849, http.md:1793-1796