## na-01
Answer: 10 listeners per event by default. It is not a hard cap. Additional listeners are allowed, but Node emits a possible memory leak warning to stderr. Change the threshold with `emitter.setMaxListeners(n)`.
Sources: events.md:1156-1201

## na-02
Answer: 511 pending connections by default. The actual queue length depends on OS settings.
Sources: net.md:416-431

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Non-integer delays are truncated to integers.
Sources: timers.md:239-248

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after finishing the last response.
Sources: http.md:3517-3577

## na-05
Answer: 16 KiB (16,384 bytes). Node v13.13.0 increased the default from 8 KiB to 16 KiB. It can be overridden with `--max-http-header-size` or `maxHeaderSize`.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` must be a power of two greater than 1. The default is `16384`. Its alias is `N`, and only one may be specified. The memory limit also requires approximately `128 * N * r <= maxmem`.
Sources: crypto.md:5158-5163, crypto.md:5164-5169

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4352-4361

## na-08
Answer: 65,536 bytes (64 KiB) by default, or 16 objects in object mode.
Sources: stream.md:346-354, stream.md:3464-3468

## na-09
Answer: On all platforms except Windows, the primary process accepts connections and distributes them round-robin across workers, attempting to avoid overloading workers. On Windows, workers accept connections directly from a shared listening socket by default.
Sources: cluster.md:98-110

## na-10
Answer: Yes. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to allow unknown options.
Sources: util.md:1500-1519, errors.md:2426-2429

## na-11
Answer: `'ax'` opens a file for appending, creates it if absent, and fails if the path already exists.
Sources: fs.md:8286-8292

## na-12
Answer: `fs.constants.S_IWUSR` is `0o200`.
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)`, or `dnsPromises.resolveCaa(hostname)` for the promise-based API.
Sources: dns.md:606-615, dns.md:1301-1307

## na-14
Answer: Port `21`.
Sources: url.md:391-393

## na-15
Answer: `'iso-8859-2'` with full ICU data.
Sources: util.md:1988-1992

## na-16
Answer: The shared pool defaults to 8,192 bytes (8 KiB). Allocations smaller than half the pool (4 KiB by default) use pooled memory. The documentation differs at exactly half, with another section saying allocations up to and including half may be pooled.
Sources: buffer.md:855-897, buffer.md:1502-1505, buffer.md:5479-5483

## na-17
Answer: The command-line flag `--max-old-space-size` overrides the Worker's `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1170-1192

## na-18
Answer: It creates a race condition because another process can change the file's state between checking and opening it. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2761

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With `--experimental-test-isolation=none`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2276-2286, test.md:1271-1287

## na-20
Answer: No. Suffix matching is case-sensitive, so `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:100-106

## na-21
Answer: NOT DOCUMENTED. The supplied documentation contains no GraphQL or MongoDB guidance.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The supplied documentation contains no Kubernetes deployment or PostgreSQL connection guidance.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation explains what happens when `maxConnections` is reached and that setting it to `0` drops all incoming connections since v21.0.0, but gives no default value.
Sources: net.md:612-621, net.md:629-631, net.md:307-317

## na-24
Answer: NOT DOCUMENTED. The documentation describes a browser-compatible `WebSocket` implementation and HTTP/2 Extended CONNECT tunneling for WebSockets, but provides no procedure for creating a WebSocket server.
Sources: http.md:4236-4236, http2.md:3731-3748

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options specify a 16 KiB request-header limit and a 300,000 ms request timeout, but give no default maximum request body size.
Sources: http.md:3517-3577