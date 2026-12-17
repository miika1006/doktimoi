## na-01
Answer: An EventEmitter prints a warning by default when more than 10 listeners are added for one event. This is not a hard cap. The emitter still accepts more listeners and writes a "possible EventEmitter memory leak" trace warning to stderr. You can change the limit for one instance with `emitter.setMaxListeners(n)`, where `Infinity` or `0` means unlimited, or for all emitters with `events.defaultMaxListeners`. `setMaxListeners` takes precedence over `defaultMaxListeners`. The `--trace-warnings` flag shows the stack trace for the warning.
Sources: events.md:1015-1024, events.md:1163-1182, events.md:1194-1195

## na-02
Answer: The default `backlog` is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-430

## na-03
Answer: If `delay` is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is the time of inactivity after the last response is written before the socket is destroyed. A value of `0` disables the keep-alive timeout. Changing the value only affects new connections, not existing ones.
Sources: http.md:1919-1933, http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes). It can be set with `--max-http-header-size` or the `maxHeaderSize` option on servers and requests. Yes, it changed: in v13.13.0 the default rose from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606, http.md:3757-3764, http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one. The default is 16384. You may specify only one of `cost` and `N`.
Sources: crypto.md:5242-5248, crypto.md:5159-5160

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode does differ: the default there is 16 (objects).
Sources: stream.md:3464-3468, stream.md:3973-3977

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers, with some logic to avoid overloading one worker. This is not the same on every OS. Round-robin is the default on all platforms except Windows. The other approach is for the primary to create the listen socket and send it to the workers, which then accept connections directly. That approach often ends up very unbalanced.
Sources: cluster.md:94-113

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an argument not configured in `options` throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to avoid the error.
Sources: util.md:1494-1515, errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` (append) but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive flag might not work with network file systems.
Sources: fs.md:8283-8293, fs.md:8336-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200` (write by owner).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)` and `dnsPromises.resolveCaa(hostname)`. Both resolve CAA (certification authority authorization) records.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: 21. If you set the port to the scheme's default, `url.port` becomes the empty string.
Sources: url.md:381-393

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: `Buffer.poolSize` defaults to 8192 bytes, and the value can be changed. The documents describe the size condition in two slightly different ways:
- **Strictly less than half:** the `allocUnsafe` section says the pool is used only when `size` is less than `Buffer.poolSize >>> 1`.
- **Up to half, inclusive:** other sections say "less than or equal to half" of `Buffer.poolSize`.

`Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:826-830, buffer.md:832-838, buffer.md:5479-5483, buffer.md:1502-1505

## na-17
Answer: The command-line `--max-old-space-size` wins. It overrides the Worker's `resourceLimits.maxOldGenerationSizeMb`. Note that V8 options like `--max-old-space-size` are not supported in the Worker's own `execArgv`.
Sources: worker_threads.md:1148-1152, worker_threads.md:1175-1182

## na-18
Answer: It creates a race condition, because another process may change the file between the two calls. Instead, open, read or write the file directly and handle the error if it doesn't exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback takes only a boolean, which doesn't match other Node.js callbacks.
Sources: fs.md:2728-2758

## na-19
Answer: For the CLI (`--test-concurrency`), the default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, the flag is ignored and concurrency is one. For the programmatic `run()` API, `concurrency` defaults to `false` (one file at a time), and `true` means `os.availableParallelism() - 1`.
Sources: cli.md:2283-2286, test.md:1271-1280, test.md:1294-1297

## na-20
Answer: No. `basename` treats the suffix as case-sensitive even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:94-106

## na-21
Answer: NOT DOCUMENTED. The documents never mention GraphQL or MongoDB. They only describe general-purpose built-ins such as `http.request`.
Sources: http.md:401-435 (search for graphql/mongodb found nothing)

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents give the type (integer) and what happens when the threshold is reached, but no default value. Outside cluster mode the connection is closed. In cluster mode it is routed to another worker by default, or closed if `server.dropMaxConnection` is `true`. Since v21.0.0, setting it to `0` drops all incoming connections; before that, `0` meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED as a built-in WebSocket server. The documents only list a browser-compatible `WebSocket` client. The closest thing is the HTTP `'upgrade'` example: listen for `server.on('upgrade', (req, socket, head) => …)` and write a `101` handshake to the raw socket yourself. That example does not implement WebSocket framing.
Sources: http.md:4229-4236, http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default request body size limit for `http.createServer`. They document the header limit (`maxHeaderSize`, 16 KiB), timeouts, and `maxRequestsPerSocket` (default 0, no limit). For bodies, they only say to use `Content-Length` to limit the response body size.
Sources: http.md:3517-3568, http.md:1882-1891, http.md:429-435