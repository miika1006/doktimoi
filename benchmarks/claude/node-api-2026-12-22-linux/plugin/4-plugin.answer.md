## na-01
Answer: By default, a single event can have up to 10 listeners. It is not a hard cap. If you add more, the `EventEmitter` still accepts them but prints a trace warning to stderr about a "possible EventEmitter memory leak". You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The value must be a positive number, otherwise a `RangeError` is thrown. `setMaxListeners` takes precedence over `defaultMaxListeners`. Running with `--trace-warnings` shows the stack trace for the warning.
Sources: events.md:1150-1195

## na-02
Answer: The default backlog is 511 (not 512). The actual queue length is decided by the OS through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-426

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, it is set to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). Setting it to 0 turns off the keep-alive timeout. Changing it only affects new connections, not existing ones.
Sources: http.md:1913-1933; http.md:3548-3552

## na-05
Answer: The default is 16 KiB (16384 bytes), set by `--max-http-header-size`. A server or request can override it with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3553-3556

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You can pass `cost` or `N`, but not both. An error is thrown when roughly `128 * N * r > maxmem`; `maxmem` defaults to `32 * 1024 * 1024`.
Sources: crypto.md:5158-5170

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB). Object mode is different: there the default is 16 objects.
Sources: stream.md:3456-3468; stream.md:3973-3978

## na-09
Answer: The default is round-robin: the primary process accepts connections and spreads them across the workers, with some logic to avoid overloading one worker. This is the default on every platform except Windows. The other method has the primary send the listen socket to the workers, which then accept connections directly. That method can end up very unbalanced in practice.
Sources: cluster.md:98-115

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in strict mode an undeclared argument throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1509-1515; errors.md:2426-2429

## na-11
Answer: `'ax'` works like `'a'` but fails if the path exists. `'ax+'` does the same for reading and appending. The exclusive `x` flag (`O_EXCL`) might not work on network file systems.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2260

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:381-405

## na-15
Answer: `'iso-8859-2'`. This is listed under encodings supported with full ICU data.
Sources: util.md:1986-1991

## na-16
Answer: `allocUnsafe` uses the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to 8192 bytes and can be changed. `Buffer.alloc()` and `Buffer.allocUnsafeSlow()` never use the pool.
Sources: buffer.md:832-838; buffer.md:1502-1505; buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If it is set on the command line, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1175-1189

## na-18
Answer: It creates a race condition, because another process may change the file between the check and the open, read or write. Open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated (use `fs.stat()` or `fs.access()`), and its callback arguments do not follow the usual Node.js pattern.
Sources: fs.md:2728-2760

## na-19
Answer: By default it runs `os.availableParallelism() - 1` test files at once. Yes, it changes: if `--experimental-test-isolation` is `'none'`, `--test-concurrency` is ignored and concurrency is 1.
Sources: cli.md:2274-2286

## na-20
Answer: No. `basename` compares the extension case-sensitively, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. GraphQL and MongoDB do not appear anywhere in the documentation.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Kubernetes and PostgreSQL do not appear anywhere in the documentation.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs only say that `server.maxConnections` is an integer. When the limit is reached, connections are closed, or in cluster mode routed to another worker. Since v21.0.0, setting it to 0 drops all connections, whereas earlier versions treated 0 as Infinity.
Sources: net.md:601-631

## na-24
Answer: NOT DOCUMENTED. The docs only describe a global `WebSocket` as "a browser-compatible implementation" (added in v22.5.0). They also mention WebSocket upgrades and HTTP/2 extended CONNECT, but give no steps for building a server.
Sources: http.md:4229-4236; http.md:1708-1716; http2.md:3729-3733

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options list header limits (`maxHeaderSize`, default 16 KiB) but no default limit on request body size.
Sources: http.md:3517-3556; http.md:429-432