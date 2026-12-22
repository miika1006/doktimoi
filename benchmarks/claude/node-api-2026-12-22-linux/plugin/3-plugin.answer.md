## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node still lets you add more listeners, but it prints a "possible EventEmitter memory leak" trace warning to stderr (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. The per-emitter setting takes precedence. A value that is not a positive number throws a `RangeError`.
Sources: events.md:1156-1201

## na-02
Answer: 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:420-426

## na-03
Answer: If the delay is larger than `2147483647` or less than `1`, Node sets it to `1`. Non-integer delays are truncated to an integer. The default delay is `1`.
Sources: timers.md:234-248

## na-04
Answer: `server.keepAliveTimeout` defaults to 5000 ms (5 seconds). This is how long the server waits for more incoming data after it finishes writing the last response, before it destroys the socket. A value of `0` turns off the keep-alive timeout. Changing the value only affects new connections.
Sources: http.md:1919-1933; https.md:231-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size` or with the `maxHeaderSize` option. Yes, it changed: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: cli.md:1594-1606; http.md:3757-3764; http.md:3553-3559

## na-06
Answer: `cost` must be a power of two greater than one. The default is `16384`.
Sources: crypto.md:5155-5160; crypto.md:5242-5244

## na-07
Answer: Exit code `9` (Invalid Argument). It means an unknown option was given, or an option that requires a value was given without one.
Sources: process.md:4352-4355

## na-08
Answer: The default is `65536` bytes (64 KiB). Object mode is different: the default there is `16` objects.
Sources: stream.md:3464-3468; stream.md:3973-3976

## na-09
Answer: By default the cluster module uses round-robin (`SCHED_RR`): the primary process accepts connections and spreads them across the workers. This is not the same on every OS. Windows is the exception and leaves distribution to the operating system (`SCHED_NONE`). You can set the policy with `cluster.schedulingPolicy` or with the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`).
Sources: cluster.md:98-105; cluster.md:885-896

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. If you set `strict: false`, it does not throw.
Sources: util.md:1509-1512; errors.md:2426-2429

## na-11
Answer: `'ax'` appends but fails if the path already exists. `'ax+'` does the same with reading and appending.
Sources: fs.md:8286-8297; fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`. The promise version is `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:606-615; dns.md:1301-1307

## na-14
Answer: Port 21.
Sources: url.md:388-398

## na-15
Answer: `'iso-8859-2'`.
Sources: util.md:1986-1991

## na-16
Answer: It uses the shared pool when `size` is less than or equal to half of `Buffer.poolSize`. `Buffer.poolSize` defaults to `8192` bytes and can be changed. `Buffer.alloc` never uses the pool.
Sources: buffer.md:832-838; buffer.md:1502-1505

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`. V8 options like this flag cannot be passed through the Worker's `execArgv`.
Sources: worker_threads.md:1148-1152; worker_threads.md:1175-1185

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open, read or write. Instead, open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated; the docs point to `fs.stat()` or `fs.access()` instead.
Sources: fs.md:2728; fs.md:2754-2758

## na-19
Answer: The default is `os.availableParallelism() - 1` test files at once. Yes, it changes: if isolation is `'none'`, `--test-concurrency` is ignored and concurrency is one, with all files running in the current process. Isolation defaults to `'process'`.
Sources: cli.md:2283-2286; test.md:1294-1297

## na-20
Answer: No. The suffix comparison is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:79-109

## na-21
Answer: NOT DOCUMENTED. The documents do not mention GraphQL or MongoDB at all.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The documents do not mention Kubernetes or PostgreSQL at all.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documents describe what happens when the `server.maxConnections` threshold is reached and say that since v21.0.0 a value of `0` drops all connections (before that, `0` was treated as `Infinity`), but they give no default value.
Sources: net.md:601-621; net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documents only describe a browser-compatible `WebSocket` client (added in v22.5.0). The closest they come to a server is an example where `http.createServer` handles the `'upgrade'` event and writes a raw 101 handshake to the socket by hand.
Sources: http.md:4229-4237; http.md:712-808

## na-25
Answer: NOT DOCUMENTED. The documents give no default limit on request body size. They only document header-size limits (`maxHeaderSize`, 16 KiB) and say that `Content-Length` limits a response body.
Sources: http.md:401-435; http.md:3517-3559