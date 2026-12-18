I've finished searching the docs and am writing up the answers now.

## na-01
Answer: By default, an `EventEmitter` lets you register up to 10 listeners for any single event. This is not a hard cap. Node still adds more listeners, but it prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`, which must be a positive number or a `RangeError` is thrown. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1156-1161, events.md:1168-1182, events.md:1194-1195

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Delays that are not whole numbers are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket.
Sources: http.md:3548-3552, https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, or for a single server or request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went up from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`; you can set only one of the two) must be a power of two greater than one. The default is 16384. The other defaults are `blockSize` 8 and `parallelization` 1.
Sources: crypto.md:5159-5160, crypto.md:5242-5247

## na-07
Answer: Exit code 9 (Invalid Argument). It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4363

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode differs: its default is 16 objects.
Sources: stream.md:3464-3468, stream.md:3973-3978

## na-09
Answer: The default is round-robin: the primary process listens on the port, accepts connections and hands them to workers in turn, with some logic to avoid overloading a worker. This is not the same on every OS. Round-robin is the default on all platforms except Windows. The other method is for the primary to create the listen socket and send it to the workers, which then accept connections directly. That method can end up very unbalanced in practice.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that case an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading plus appending. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8286-8297, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise version. It returns an array of objects such as `{critical: 0, iodef: ...}` or `{critical: 128, issue: ...}`.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the protocol's default, `url.port` becomes `''`.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. `latin2` is one of its aliases. This table is listed under encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes, and you can change it. `allocUnsafe` uses the pool only for small sizes, but the docs word the cutoff two ways:
- One passage says the pool is used only when `size` is less than `Buffer.poolSize >>> 1`, which is half the pool size rounded down.
- Another says `allocUnsafe(size).fill(fill)` uses the pool when `size` is less than or equal to half of `Buffer.poolSize`.

`Buffer.alloc` never uses the pool.
Sources: buffer.md:826-830, buffer.md:832-838, buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line argument is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that you cannot pass V8 options such as `--max-old-space-size` through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1180-1189

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. The docs say to open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, unlike other Node callbacks that start with `err`.
Sources: fs.md:2728, fs.md:2734-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. If `--experimental-test-isolation` is set to `'none'`, `--test-concurrency` is ignored and concurrency is one.
Sources: cli.md:2283-2286

## na-20
Answer: No. The suffix match is case-sensitive even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The docs never mention GraphQL or MongoDB; the only built-in database module they describe is `node:sqlite` (`DatabaseSync`).
Sources: sqlite.md:83-122

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL never appear in the docs; the only built-in database client documented is SQLite (`node:sqlite`).
Sources: sqlite.md:83-113

## na-23
Answer: NOT DOCUMENTED. The docs give no default for `server.maxConnections`. They only say that when the limit is reached, Node closes the connection outside cluster mode. In cluster mode it routes the connection to another worker unless `server.dropMaxConnection` is `true`.
Sources: net.md:612-621

## na-24
Answer: NOT DOCUMENTED. The docs give no built-in WebSocket server API. They do document:
- `WebSocket` in `node:http`, described as a browser-compatible implementation.
- An example of the `'upgrade'` event that writes a raw 101 handshake to the socket.
- The HTTP/2 extended CONNECT protocol (`enableConnectProtocol`).
Sources: http.md:4229-4236, http.md:716-808, http2.md:3731-3774

## na-25
Answer: NOT DOCUMENTED. The docs give no default limit on request body size for `http.createServer`. The limits they do list cover headers, for example `maxHeaderSize` at 16384 bytes and `maxRequestsPerSocket` at 0 (no limit).
Sources: http.md:3553-3556, http.md:1882-1891, http.md:429-435