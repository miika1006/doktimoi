## na-01
Answer: 10 listeners per event by default. This is a soft limit. Additional listeners are allowed, but Node emits a warning to stderr. You can change the threshold with `emitter.setMaxListeners(n)` or `events.defaultMaxListeners`.
Sources: events.md:1156-1172

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length through its settings.
Sources: net.md:420-423

## na-03
Answer: A delay greater than `2147483647` ms or less than `1` ms is reset to `1` ms. Non-integer delays are truncated to integers.
Sources: timers.md:234-243

## na-04
Answer: 5 seconds (5000 ms) of inactivity after finishing the last response. Setting `server.keepAliveTimeout` to `0` disables this timeout.
Sources: http.md:1913-1934

## na-05
Answer: 16 KiB (16384 bytes) by default. Node v13.13.0 increased it from 8 KiB to 16 KiB. You can override it with `--max-http-header-size` or the server’s `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` must be a power of two greater than 1. The default is `16384`. Its alias is `N`, and only one of the two may be specified. Approximately `128 * N * r > maxmem` causes an error.
Sources: crypto.md:5159-5167

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4354-4355

## na-08
Answer: The default `highWaterMark` is 65536 bytes (64 KiB), or 16 objects in object mode. It is a backpressure threshold, not a strict memory limit.
Sources: stream.md:349-354, stream.md:378-381, stream.md:3467-3468, stream.md:3598-3600

## na-09
Answer: By default, the primary process distributes connections round-robin across workers, with adjustments to avoid overloading workers. Windows uses OS-managed scheduling (`SCHED_NONE`), where workers accept connections directly.
Sources: cluster.md:98-109, cluster.md:885-896

## na-10
Answer: Yes. `strict` defaults to `true`, so unknown arguments cause an error. Set `strict: false` to allow them.
Sources: util.md:1509-1512

## na-11
Answer: `'ax'` opens a file for appending and creates it only if the path does not already exist. The exclusive flag may not work on network file systems.
Sources: fs.md:8286-8289, fs.md:8337-8340

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2257

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise-based API.
Sources: dns.md:437, dns.md:592-610, dns.md:1199, dns.md:1293-1305

## na-14
Answer: Port `21`.
Sources: url.md:388-393

## na-15
Answer: `iso-8859-2`, supported by default with full ICU data.
Sources: util.md:1977-1991

## na-16
Answer: `Buffer.allocUnsafe()` uses the shared pool for allocations smaller than `Buffer.poolSize >>> 1`, which is 4096 bytes (4 KiB) by default. The pool defaults to 8192 bytes (8 KiB).
Sources: buffer.md:826-830, buffer.md:867-871, buffer.md:1496-1505

## na-17
Answer: The command-line flag `--max-old-space-size` overrides the Worker’s `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1180-1182

## na-18
Answer: It creates a race condition because another process can change the file’s state between checking and opening it. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2758

## na-19
Answer: The CLI defaults to running up to `os.availableParallelism() - 1` test files concurrently. With `--experimental-test-isolation=none`, concurrency is 1 and `--test-concurrency` is ignored.
Sources: cli.md:2274-2286, test.md:447-464

## na-20
Answer: No. `path.basename()` compares suffixes case-sensitively even on Windows, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:95-105

## na-21
Answer: NOT DOCUMENTED  
The documentation describes built-in `fetch()`, HTTP requests and TCP connections but gives no GraphQL query or MongoDB connection procedure.
Sources: globals.md:491-509, http.md:3766-3768, http.md:3882-3919, net.md:1655-1669

## na-22
Answer: NOT DOCUMENTED  
The documentation describes TCP connections and built-in SQLite support but gives no Kubernetes deployment or PostgreSQL connection procedure.
Sources: net.md:1655-1669, sqlite.md:14-18, sqlite.md:83-92

## na-23
Answer: NOT DOCUMENTED  
The documentation explains the connection threshold and states that setting it to `0` drops all incoming connections since v21.0.0, whereas previously `0` meant `Infinity`.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED  
The documentation shows an HTTP server handling an `'upgrade'` event, returning a `101` response and echoing socket data, but does not provide a complete WebSocket server implementation.
Sources: http.md:725-746, http.md:1637-1661, globals.md:1150-1168

## na-25
Answer: NOT DOCUMENTED  
The documentation describes streaming large request bodies, a default request-header limit of 16 KiB and a request timeout, but specifies no default maximum request body size.
Sources: http.md:12-16, http.md:2624-2627, http.md:3553-3563