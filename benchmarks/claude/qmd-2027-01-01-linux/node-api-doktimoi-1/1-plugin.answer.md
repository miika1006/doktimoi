## na-01
Answer: The default is a maximum of 10 listeners per event (`events.defaultMaxListeners`). It is not a hard cap. The emitter still accepts more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr, named `MaxListenersExceededWarning`. You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. Setting the default to a value that is not a positive number throws a `RangeError`. `setMaxListeners(n)` takes precedence over the default.
Sources: events.md:1150-1201; process.md:628-638, 685-687

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-423

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: 5000 ms (5 seconds), set by `keepAliveTimeout`/`server.keepAliveTimeout`. This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. The https server uses the same 5000 ms default.
Sources: http.md:1915-1925, 3548-3552; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with `--max-http-header-size` or overridden per server or request with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3556, 3749-3764

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You can give `cost` or `N`, but not both.
Sources: crypto.md:5239-5248 (the `crypto.scryptSync` option list; `crypto.scrypt` at crypto.md:5155-5174 documents the same algorithm)

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode differs: its default is 16 (objects). You can change these defaults with `stream.setDefaultHighWaterMark()`.
Sources: stream.md:3464-3468, 3478-3481, 3973-3976

## na-09
Answer: The default is round-robin (`SCHED_RR`). The primary process accepts connections and hands them out to workers in turn. This is not the same on every OS: Windows is the exception and leaves distribution to the operating system. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is effectively frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:885-896, 98-105

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` is like `'a'` but fails if the path exists. `'ax+'` does the same for read-and-append. The exclusive `x` flag (`O_EXCL`) may not work on network file systems.
Sources: fs.md:8283-8297, 8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API. Both resolve CAA records.
Sources: dns.md:606-615, 1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-401

## na-15
Answer: `'iso-8859-2'`. This is from the table of encodings supported by default with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the pre-allocated internal pool only when `size` is less than `Buffer.poolSize >>> 1` (half the pool size, rounded down; 4 KiB with the default). Elsewhere the docs say "less than or equal to half". The pool size is `Buffer.poolSize`, which defaults to 8192 bytes. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:824-838, 867-872, 1502, 5477-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options such as `--max-old-space-size` are not supported in the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152, 1180-1182

## na-18
Answer: It creates a race condition, because another process can change the file's state between the check and the open. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists()` is also deprecated, and its callback takes a single boolean instead of the usual `err` first, which is another reason `fs.access()` is recommended.
Sources: fs.md:2728, 2744-2760

## na-19
Answer: By default, `--test-concurrency` is `os.availableParallelism() - 1` test files at once. Yes, it changes: if isolation is `'none'`, the flag is ignored, all files run in the test runner process, and concurrency is one.
Sources: cli.md:2283-2286; test.md:461-463, 1294-1297

## na-20
Answer: No. `path.basename` treats the suffix as case-sensitive even on Windows. `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear in the documents. The only deployment-related content is Corepack's offline workflow (running `corepack pack` while preparing a deploy image).
Sources: corepack.md:92-100

## na-23
Answer: NOT DOCUMENTED. The `server.maxConnections` entry gives its type ({integer}) and what happens at the threshold, but no default. Since v21.0.0, setting it to 0 drops all incoming connections; before that, 0 meant Infinity.
Sources: net.md:601-621, 307-309

## na-24
Answer: NOT DOCUMENTED. The documents describe `WebSocket` only as a browser-compatible implementation, which is global and can be disabled with `--no-experimental-websocket`. They include no WebSocket server API. The only related example is an `http` server `'upgrade'` handler that writes a 101 handshake by hand and echoes the socket.
Sources: http.md:725-808, 4229-4237; globals.md:1152-1168; cli.md:1718-1724

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list no request body size limit. Related limits that are documented: `maxHeaderSize` defaults to 16384 bytes, `requestTimeout` to 300000 ms, and `headersTimeout` to 60000 ms.
Sources: http.md:3517-3577, 1839-1849