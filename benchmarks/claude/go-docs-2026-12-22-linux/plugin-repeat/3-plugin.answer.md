## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if`/`else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. The workaround was to pass the variable to the closure as an argument, as in `go func(u string){...}(v)`. In Go 1.22, each iteration creates new variables to avoid these accidental sharing bugs.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is new in Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all OSes, the runtime also periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually (with the environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this arrived in Go 1.13. Yes, digits can be grouped with underscores, such as `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now, the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory. It works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. A form like `go1.21.3+auto` sets the default toolchain to start from. In go.mod (or go.work), the `go` line sets the minimum required Go version. The `toolchain` line sets a preferred toolchain, which takes precedence over the `go` line when choosing a toolchain.
Sources: doc/toolchain.md:8-38, 47-60

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and PGO is on for binaries that have a `default.pgo` file in the main package's directory. In Go 1.20 it was a preview: `-pgo=auto` looked for `default.pgo` in the same place, but only worked with a single main package. `-pgo=off` turns it off.
Sources: doc/go1.21.md:178-186, 260-268; doc/go1.20.md:152-162

## go-12
Answer: By default, an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`. If you raise it, `DB.SetConnMaxIdleTime` can release the extra connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders vary by database and driver. Examples use `?`, but the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-26; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix (such as `v1.5.0-beta`, `vx.x.x-beta.2`) counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar's directive list also includes `tool` and `ignore` directives. The toolchain document separately describes a `toolchain` line in go.mod.
Sources: ref/mod.md:398-399, 471-485; doc/toolchain.md:35-38

## go-16
Answer: `GOPROXY` holds a list of proxies, which the go command tries in order until one gives a successful response or a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module. If the URL is followed by a comma, the command moves to the next source only after a 404 or 410. If it is followed by a pipe (`|`), it moves on after any error, including timeouts.
Sources: ref/mod.md:2895-2906, 4466-4473

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap + GC roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, followed by the module path, for example `go mod init example/hello` (which prints "go: creating new go.mod: module example/hello").
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where `-fuzz` takes a regex matching a single fuzz test. By default, all other tests in the package run before fuzzing begins. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it; `-fuzztime` is one of the related options. It should run on a platform with coverage instrumentation (AMD64 or ARM64). A plain `go test` runs the fuzz test like a unit test, using only the seed corpus.
Sources: doc/security/fuzz/index.md:74-93, 100-114; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, and they give no deployment instructions for them.
Sources: none (searched the index; no matches for django, ruby or rails)

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform, Ansible or infrastructure provisioning.
Sources: none (searched the index; no matches)

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine-learning models or running blockchain nodes.
Sources: none (searched the index; no relevant matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default value outright. It uses GOGC values of 100, 50 and 200 in examples (for instance "42 MiB for a GOGC of 100"). It says GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-119, 129-157

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy (a web server implementing the GOPROXY protocol that serves version info, go.mod files and module zips) but give no count of the modules the public proxy serves.
Sources: ref/mod.md:4736-4739, 2895-2906