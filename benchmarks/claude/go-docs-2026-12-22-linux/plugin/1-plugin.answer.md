## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than having them share memory directly.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice it does not remove elements; it sets every element to its zero value. The new reflect method `Value.Clear` does the same thing.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, a "for" loop created its variables once and updated them on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids these accidental sharing bugs. For the older behaviour, the FAQ's workaround is to pass the variable as an argument to the closure, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This changed in Go 1.25. On Linux the runtime now looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before Go 1.25 the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 passes function arguments and results in registers. Benchmarks showed programs running about 5% faster and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`); this arrived in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, which lets a type alias take type parameters like a defined type. In Go 1.24 you can still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The environment variable is `GOMEMLIMIT`; you can also use `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and still applies when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `<name>+auto` form, e.g. `go1.21.3+auto`, sets which toolchain to start from. In go.mod, the `toolchain` directive suggests a toolchain. It cannot be lower than the `go` version, and it only takes effect in the main module when the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21. `go build` finds a `default.pgo` file automatically and enables PGO. It looks for a pprof CPU profile named `default.pgo` in the main package's directory. You can name a different file with `-pgo=<path>` or turn PGO off with `-pgo=off`. In Go 1.20, PGO was a preview and you had to opt in with `-pgo=auto`.
Sources: doc/go1.21.md:260-268; doc/pgo.md:55-56; doc/go1.20.md:151-162

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and comes with no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The reference's "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also describes a separate `toolchain` directive.
Sources: ref/mod.md:397-398; ref/mod.md:339-353; ref/mod.md:629-634

## go-16
Answer: `GOPROXY` holds a list of proxies, and the go command tries them in order until one succeeds or returns a terminal error. If a proxy has no module, it answers 404 (Not Found) or 410 (Gone). What happens next depends on the separator after that proxy's URL:
- **Comma:** the go command moves to the next source only after a 404 or 410.
- **Pipe (`|`):** it moves on after any error, including timeouts.

The list can also contain the keywords `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4466-4473

## go-17
Answer: 5 MiB. GOGC 50 means 50% of the 10 MiB of GC work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is target = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, followed by the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. You can also set `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache. Fuzzing support was added in Go 1.18.
Sources: doc/security/fuzz/index.md:181-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django, Ruby and Rails do not appear in the indexed documentation.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear in the documentation; the only hits for "infrastructure" are unrelated (LLVM, type checker).
Sources: doc/faq.md:1961-1969; doc/devel/weekly.html:extracted-lines:3114-3266

## go-22
Answer: NOT DOCUMENTED. "Blockchain" does not appear anywhere in the documentation, and the search found no guidance on machine learning.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how to set GOGC (the `GOGC` environment variable or `SetGCPercent`, with `GOGC=off` disabling the GC) and uses 50, 100 and 200 as examples, but never states the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The docs say the go command downloads public modules from the proxy.golang.org mirror by default, but give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30