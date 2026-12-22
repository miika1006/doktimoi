I've finished the searches and am writing up the answers. Four questions aren't answered in the documents: go-20, go-21, go-22 and go-24. A fifth, go-23, is only partly covered.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass the data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, alongside `min` and `max`. On a map it deletes all elements; on a slice it zeroes all elements and does not remove them. The matching new `reflect.Value.Clear` method does the same thing.
Sources: doc/go1.21.md:40-51; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so closures shared them. From Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. The older fix was to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:24-32; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally matches the "CPU limit" option. The "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Separately, Go 1.19 added register passing on `riscv64`, with typical gains of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.19.md:64-67

## go-07
Answer: Use the prefix `0b` or `0B`, e.g. `0b1011`. This arrived in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it applies even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on toolchain switching. The form `<name>+auto`, e.g. `go1.21.3+auto`, sets which toolchain the decision starts from. The `toolchain` directive in go.mod suggests a minimum toolchain, which can be newer than the strict `go` minimum. If there is no `toolchain` line, it is treated as `toolchain goV`, where V comes from the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:134-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a pprof CPU profile named `default.pgo` found in the main package's directory. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile file. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:180-187; doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`, and `DB.SetConnMaxIdleTime` can release extra idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The documents don't give one single list. The lexical-elements section of the reference names `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same reference adds `tool` and `ignore`. The go.mod reference page also documents `toolchain` and `godebug` directives.
Sources: ref/mod.md:397-398; ref/mod.md:471-485; doc/modules/gomod-ref.md:221-227; doc/modules/gomod-ref.md:255-256; doc/modules/gomod-ref.md:673-677

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. The go command tries each proxy in turn until it gets a successful response or a terminal error. A proxy answers 404 (Not Found) or 410 (Gone) when it doesn't have the module. After a comma, the go command moves on to the next source only on a 404 or 410. After a pipe (`|`), it moves on after any error, including timeouts. The list can also include `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4466-4472

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set counts: new heap = (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-18
Answer: `go mod init`, giving it the module path. In the tutorial: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, e.g. `go test -fuzz=Fuzz` in the tutorial. Related options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache. The default settings work for most cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:308-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails. The closest material is the GC guide's advice about memory limits in deployment environments.
Sources: doc/gc-guide.html:extracted-lines:203-209 (searched; no Django or Rails matches)

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents cover neither machine-learning training nor blockchain nodes; they only point to the Go Wiki for general learning resources.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default. It works through examples with GOGC=100 (e.g. "42 MiB for a GOGC of 100"), says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, and says `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents only say that proxy.golang.org is a public, Google-run module mirror that the go command uses by default for public modules. They give no number of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3491-3522; doc/go1.13.md:23-30