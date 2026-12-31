## na-01
Answer: 10 listeners per event by default. It is not a hard cap. Additional listeners are allowed, but Node emits a possible memory leak warning. The threshold is configurable.
Sources: events.md:1156-1182

## na-02
Answer: 511 pending connections by default. The operating system determines the actual queue length.
Sources: net.md:416-431

## na-03
Answer: Delays greater than 2,147,483,647 ms or less than 1 ms are reset to 1 ms. Non-integer delays are truncated to integers.
Sources: timers.md:235-248

## na-04
Answer: 5,000 ms (5 seconds) of inactivity after finishing the last response, before destroying the socket.
Sources: http.md:3517-3577

## na-05
Answer: 16 KiB (16,384 bytes). The default increased from 8 KiB to 16 KiB in Node.js v13.13.0. It can be overridden with `--max-http-header-size` or the server’s `maxHeaderSize` option.
Sources: cli.md:1594-1606, http.md:3553-3556

## na-06
Answer: `cost` must be a power of two greater than 1. The default is 16,384. `N` is an alias, and only one of the two may be specified.
Sources: crypto.md:5158-5163

## na-07
Answer: Exit status `9` (Invalid Argument). This also applies when an option requiring a value is supplied without one.
Sources: process.md:4352-4361

## na-08
Answer: 65,536 bytes (64 KiB) by default, or 16 objects in object mode.
Sources: stream.md:346-354, stream.md:3464-3468

## na-09
Answer: On all platforms except Windows, the primary process accepts connections and distributes them round-robin, with adjustments to avoid overloading workers. On Windows, workers accept connections directly from a shared listening socket by default.
Sources: cluster.md:98-109

## na-10
Answer: Yes. `strict` defaults to `true`, so an undeclared option throws `ERR_PARSE_ARGS_UNKNOWN_OPTION`. Set `strict: false` to allow unknown options.
Sources: util.md:1502-1519, errors.md:2418-2429

## na-11
Answer: `'ax'` opens for appending but fails if the path already exists. The exclusive flag may not work on network file systems.
Sources: fs.md:8289, fs.md:8337-8340

## na-12
Answer: `0o200` (`fs.constants.S_IWUSR`).
Sources: fs.md:2254-2258

## na-13
Answer: `dns.resolveCaa(hostname, callback)` or its promise-based equivalent, `dnsPromises.resolveCaa(hostname)`.
Sources: dns.md:592-615, dns.md:1293-1307

## na-14
Answer: Port `21`.
Sources: url.md:391-393

## na-15
Answer: `iso-8859-2`, with full ICU data.
Sources: util.md:1986-1992

## na-16
Answer: The shared pool defaults to 8,192 bytes (8 KiB). The `allocUnsafe` section specifies allocations smaller than half the pool (4,096 bytes by default), but another passage includes exactly half, so the documentation conflicts at that boundary.
Sources: buffer.md:823-838, buffer.md:1496-1502, buffer.md:5479-5483

## na-17
Answer: The command-line `--max-old-space-size` overrides the Worker’s `resourceLimits.maxOldGenerationSizeMb` setting.
Sources: worker_threads.md:1170-1199

## na-18
Answer: It creates a race condition because another process can change the file between the existence check and opening it. Open the file directly and handle any resulting error.
Sources: fs.md:2754-2758

## na-19
Answer: The CLI defaults to `os.availableParallelism() - 1` concurrent test files. With `--experimental-test-isolation=none`, concurrency is one and `--test-concurrency` is ignored. The programmatic `run()` API separately defaults to one file at a time.
Sources: cli.md:2283-2286, test.md:449-467, test.md:1271-1287

## na-20
Answer: No. Suffix matching is case-sensitive, even on Windows. Calling `path.win32.basename('C:\\foo.HTML', '.html')` returns `'foo.HTML'`.
Sources: path.md:100-106

## na-21
Answer: NOT DOCUMENTED. The supplied documentation contains no references to GraphQL or MongoDB.
Sources: none

## na-22
Answer: NOT DOCUMENTED. The supplied documentation contains no references to Kubernetes or PostgreSQL.
Sources: none

## na-23
Answer: NOT DOCUMENTED. The documentation explains what happens when the threshold is reached and says that setting it to `0` drops all incoming connections since v21.0.0, but gives no default value.
Sources: net.md:601-621

## na-24
Answer: NOT DOCUMENTED. The documentation demonstrates handling an HTTP `upgrade` event, writing a `101` response and echoing socket data, but does not provide a complete WebSocket server implementation.
Sources: http.md:712-808, http.md:4229-4236

## na-25
Answer: NOT DOCUMENTED. The `http.createServer` options specify a 16 KiB default request-header limit and a 300,000 ms request timeout, but no default maximum request body size.
Sources: http.md:3517-3577