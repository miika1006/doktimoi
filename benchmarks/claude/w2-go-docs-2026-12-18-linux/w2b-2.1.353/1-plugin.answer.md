I've finished searching. Here are the answers.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language only needs one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels instead of having them share memory directly.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. The new `reflect.Value.Clear` method does the same thing.
Sources: doc/go1.21.md:36-51; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. This applies to files that require Go 1.22 or newer, through their go.mod or a per-file build constraint. `vet` no longer reports these references for such files. On older code, you can bind the current value by passing it to the closure as an argument.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:129-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: The new convention, which passes arguments and results in registers instead of on the stack, arrived in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-39; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory, and it is respected even when `GOGC=off`. Small limits, around tens of MB or less, are less likely to be respected.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain, for example `toolchain go1.21.0`. Its version cannot be lower than the `go` directive. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, starting with Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program. PGO had been a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any time. You can change the limit with `DB.SetMaxIdleConns`, and raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. The examples use `?`, but the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix such as `v1.5.0-beta` counts as unstable, and unstable versions have no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. The same is true of versions with major version 0.
Sources: ref/mod.md:130-133

## go-15
Answer: The lexical section of the modules reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-398; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` is a list of proxies, and the go command tries each in order until it gets a successful response or a terminal error. A proxy returns 404 or 410 to say it doesn't have the module. What happens next depends on the separator. After a comma, the go command moves to the next URL only on a 404 or 410, and treats every other error as terminal. After a pipe, it moves to the next source on any error, including non-HTTP errors.
Sources: ref/mod.md:4464-4480

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work, since the formula is Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted. For comparison, GOGC 100 gives 10 MiB, for an 18 MiB total heap.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`. The argument is the module path.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag and a regex that matches a single fuzz test, for example `go test -fuzz=FuzzTestName` or `go test -fuzz FuzzFoo`. By default all other tests in the package run first. Fuzzing then continues until it finds a failing input or you cancel it (Ctrl^C). Related options are `-fuzztime` and `-fuzzminimizetime`. Fuzzing should run on a platform with coverage instrumentation, currently AMD64 and ARM64. Without `-fuzz`, a fuzz test runs like a unit test against its seed corpus.
Sources: doc/security/fuzz/index.md:72-114; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear anywhere in the documents, and they say nothing about deploying a Go service with those frameworks.
Sources: doc/faq.md; doc/jsonv2-migration.md (searched; no relevant matches)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning infrastructure don't appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Blockchain doesn't appear in the documents, and they don't cover training machine learning models in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, and that `GOGC=off` disables the GC. Its examples use a value of 100, but it never says that 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public Google-run module mirror that the go command uses by default, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3491-3522; doc/go1.13.md:23-30