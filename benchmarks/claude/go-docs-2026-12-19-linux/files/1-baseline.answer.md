## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and they consider the `if`/`else` form clearer even though it is longer.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so only one goroutine at a time is responsible for a particular piece of data, and coordinate with goroutines and channels. The `sync` and `sync/atomic` packages are still fine for simple tasks such as reference counts or small-scale mutual exclusion.
Sources: doc/faq.md:1290-1312; doc/effective_go.html:2725-2726

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice it does not remove anything; it sets all of the slice's elements to their zero value.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so closures (for example goroutines) shared one variable and could all print the last value. From Go 1.22, each iteration creates new variables. Older workarounds were to pass the value as an argument or write `v := v`, and `go vet` helps catch the problem.
Sources: doc/go1.22.md:26-33; doc/faq.md:1444-1518

## go-05
Answer: Starting in Go 1.25 on Linux, if the process's cgroup has a CPU bandwidth limit lower than the number of logical CPUs, `GOMAXPROCS` defaults to that limit. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviours turn off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: About 5% faster in benchmarks, with binaries typically about 2% smaller (Go 1.17). It was enabled for 64-bit x86 on Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support behind `GOEXPERIMENT=aliastypeparams`, and only within a single package. In 1.24 the feature could be turned off with `GOEXPERIMENT=noaliastypeparams`, a setting that was to be removed in Go 1.25. The draft Go 1.28 notes say the compiler wrongly checked for language version 1.23. Starting with 1.28, declaring a generic type alias requires language version Go 1.24 or later (for example `go 1.24` in `go.mod`).
Sources: doc/go1.23.md:39-41; doc/go1.24.md:21-25; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or equivalently `runtime/debug.SetMemoryLimit`. The limit works together with `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-163

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. It is shorthand for `local+auto` and is set in `$GOROOT/go.env`. The `toolchain` directive declares a suggested Go toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. (The `go` line, by contrast, sets the minimum required Go version.)
Sources: doc/toolchain.md:32-38,52-56,208-222; doc/modules/gomod-ref.md:219-238

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. `go build` then looks for a CPU profile named `default.pgo` in the main package's directory and turns on PGO if it finds one. Use `-pgo=off` to disable it, or `-pgo=/path/to/profile` to pass a profile explicitly.
Sources: doc/pgo.md:53-67; doc/go1.21.md:181-184,263-264

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the `pq` driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-77,145-158

## go-15
Answer: The documents are not fully consistent:
- The lexical section of the modules reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`.
- The reference's grammar also includes `tool` and `ignore`.
- The reference and the go.mod reference also document `toolchain` and `godebug` directives.

So the full set documented is `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract` and `ignore`.
Sources: ref/mod.md:397-398,475-485,642,662; doc/modules/gomod-ref.md (section headings at 68,136,219,253,294,349,396,531,578,671)

## go-16
Answer: If no module is found at the first `GOPROXY` entry, the `go` command tries the next entry in the list, and reports an error if no entries are left. Whether it falls back depends on the separator:
- **Comma:** it falls back only after a 404 (Not Found) or 410 (Gone) response.
- **Pipe (`|`):** it falls back after any error, including timeouts.

If a module is found but none contains the package, that is reported as an error rather than a fallback.
Sources: ref/mod.md:294-328, 2888-2903

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: the formula is Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`, given the module path. In the tutorial that is `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex matching a single fuzz test. All other tests in the package run first. Fuzzing continues until a failing input is found or you cancel it (Ctrl-C). Useful flags:
- `-fuzztime`: total time or iterations; runs indefinitely by default.
- `-fuzzminimizetime`: time per minimization attempt; default 60s, and `0` disables minimization.
- `-parallel`: number of fuzzing processes; default `$GOMAXPROCS`.

Without `-fuzz`, `go test` just runs the seed corpus like a unit test.
Sources: doc/security/fuzz/index.md:72-93,178-199; doc/tutorial/fuzz.md:309

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django, Ruby on Rails, or deploying Go services with them.
Sources: searched whole corpus (no matches)

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible or infrastructure provisioning.
Sources: searched whole corpus (no matches)

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine-learning training or blockchain nodes.
Sources: searched whole corpus (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and uses GOGC 100 as an example value, but never says what the default is.
Sources: doc/gc-guide.html:416-447; doc/diagnostics.html

## go-24
Answer: NOT DOCUMENTED. The modules reference describes `proxy.golang.org` as the default public proxy (`GOPROXY` defaults to `https://proxy.golang.org,direct`) but gives no count of modules it serves.
Sources: ref/mod.md:3511,3756