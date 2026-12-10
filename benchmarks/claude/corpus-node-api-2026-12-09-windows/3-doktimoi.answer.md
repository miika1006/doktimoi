## na-01
Answer: The default is 10 listeners per event. It is not a hard cap. Node lets you add more listeners but prints a trace warning to stderr about a "possible EventEmitter memory leak" (a `MaxListenersExceededWarning`). You can change the limit for one emitter with `emitter.setMaxListeners(n)`, or for all emitters with `events.defaultMaxListeners`. A per-emitter `setMaxListeners` takes precedence over the global default. Setting `defaultMaxListeners` to anything other than a positive number throws a `RangeError`.
Sources: events.md:1150-1201; process.md:672-693

## na-02
Answer: The default backlog is 511 (not 512). The OS decides the actual queue length through sysctl settings such as `tcp_max_syn_backlog` and `somaxconn` on Linux.
Sources: net.md:402-447

## na-03
Answer: If the delay is larger than 2147483647 or less than 1, Node sets it to 1. Non-integer delays are truncated to an integer. The default delay is 1.
Sources: timers.md:222-248

## na-04
Answer: 5000 ms (5 seconds), set by `server.keepAliveTimeout` or the `keepAliveTimeout` option of `createServer`. A value of 0 turns the keep-alive timeout off. A changed value only applies to new connections. HTTPS uses the same 5000 ms default.
Sources: http.md:1913-1933; http.md:3517-3577; https.md:225-233

## na-05
Answer: The default is 16 KiB (16384 bytes). You can change it with `--max-http-header-size`, and override it per server or per client request with the `maxHeaderSize` option. It did change: in v13.13.0 the default went from 8 KiB to 16 KiB.
Sources: http.md:3749-3764; cli.md:1594-1606; http.md:3517-3577

## na-06
Answer: `cost` (alias `N`) must be a power of two greater than one, and the default is 16384. You may give only one of `cost` and `N`. There is also a memory limit: it is an error when roughly `128 * N * r > maxmem`, and `maxmem` defaults to 32 MiB.
Sources: crypto.md:5159-5167; crypto.md:5223-5281

## na-07
Answer: Exit code 9, "Invalid Argument". It means either an unknown option was given, or an option that needs a value was given without one.
Sources: process.md:4323-4363

## na-08
Answer: The default is 65536 bytes (64 KiB). Object mode does differ: its default is 16 objects. `stream.getDefaultHighWaterMark(objectMode)` returns these values.
Sources: stream.md:3456-3468; stream.md:3952-4008; stream.md:3597-3645

## na-09
Answer: By default it uses round-robin: the primary process accepts connections and hands them out to the workers. This is not the same on every OS. Windows is the exception and defaults to `SCHED_NONE`, where the OS distributes connections. You can set the policy with `cluster.schedulingPolicy` or the `NODE_CLUSTER_SCHED_POLICY` environment variable (`'rr'` or `'none'`). The setting is frozen once the first worker is spawned or `setupPrimary()` is called.
Sources: cluster.md:879-896; cluster.md:90-136

## na-10
Answer: Yes, by default. `strict` defaults to `true`, and in that mode an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. With `strict: false` it does not throw.
Sources: util.md:1494-1533; errors.md:2418-2429

## na-11
Answer: `'ax'` appends but fails if the path exists. `'ax+'` is the read-and-append version of the same flag.
Sources: fs.md:8281-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2248-2296

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` in the promises API.
Sources: dns.md:592-615; dns.md:1293-1307

## na-14
Answer: Port 21.
Sources: url.md:370-458

## na-15
Answer: `'iso-8859-2'`. This mapping is listed under the encodings supported by default with full ICU data.
Sources: util.md:1986-2023

## na-16
Answer: `allocUnsafe` takes memory from the shared pool only when the size is less than `Buffer.poolSize >>> 1`, which is half the pool size (4 KiB with the default). `Buffer.poolSize` defaults to 8192 bytes, and you can change it. The docs word the threshold slightly differently in two places: one says "less than", another says "less than or equal to" half the pool size. `allocUnsafeSlow` never uses the pool.
Sources: buffer.md:766-838; buffer.md:840-897; buffer.md:1496-1505; buffer.md:5479-5483

## na-17
Answer: `--max-old-space-size` wins. If that command-line flag is set, it overrides `resourceLimits.maxOldGenerationSizeMb`.
Sources: worker_threads.md:1135-1192

## na-18
Answer: It creates a race condition, because another process can change the file between the check and the open. The recommended approach is to open, read or write the file directly and handle the error if it does not exist. `fs.exists` is also deprecated in favour of `fs.stat()` or `fs.access()`.
Sources: fs.md:2711-2784

## na-19
Answer: The CLI runs `os.availableParallelism() - 1` test files at once by default. It does change without isolation: with `--experimental-test-isolation=none`, the `--test-concurrency` flag is ignored and concurrency is 1. The programmatic `run()` API is different: its `concurrency` option defaults to `false`, which means one file at a time.
Sources: cli.md:2274-2286; test.md:1271-1354

## na-20
Answer: No. `basename` treats the suffix as case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:69-109

## na-21
Answer: NOT DOCUMENTED. Neither GraphQL nor MongoDB appears anywhere in the documents.
Sources: none

## na-22
Answer: NOT DOCUMENTED. Neither Kubernetes nor PostgreSQL appears anywhere in the documents.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The docs say that once connections reach `server.maxConnections`, Node closes new ones outside cluster mode or routes them to another worker in cluster mode, and emits `'drop'`. They give no default value.
Sources: net.md:601-631; net.md:299-317

## na-24
Answer: NOT DOCUMENTED. The only built-in `WebSocket` mentioned is a browser-compatible implementation (added in v22.5.0), and there is no server API. The `http` docs do show an example that answers the `'upgrade'` event with a 101 handshake and then echoes the raw socket, but that is not a WebSocket server.
Sources: http.md:4229-4240; http.md:706-808

## na-25
Answer: NOT DOCUMENTED. The `createServer` options cover timeouts (`requestTimeout` defaults to 300000 ms), header size (16 KiB) and header count (2000), but none limits the body size.
Sources: http.md:3517-3577; http.md:1818-1826