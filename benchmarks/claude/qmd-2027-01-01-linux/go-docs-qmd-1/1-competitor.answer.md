I answered all 24 questions from the supplied docs using BM25 search only. Six have no answer in the corpus: go-20, go-21, go-22, go-23 (the default GOGC value) and go-24.

## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." You can structure the program with goroutines and channels so that only one goroutine at a time is responsible for a given piece of data. Effective Go states the same rule.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:2726-2727

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same variable, so all closures shared it (for example, goroutines printing `c, c, c`). The workarounds were to pass the value as an argument or to write `v := v`. Go 1.22 creates a new variable for each iteration, which removes the problem.
Sources: doc/faq.md:1444-1518

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. On all OSes, the runtime also updates it periodically when the CPU count or cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviors turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 added it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24; Go 1.23 only had preview support behind `GOEXPERIMENT=aliastypeparams`. The draft Go 1.28 release notes add one point: because of an oversight, the compiler checked for language version 1.23. From Go 1.28 on, declaring a generic alias requires `go 1.24` or later.
Sources: doc/go1.24.md:21-23; doc/go1.23.md:39-42; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It still applies when `GOGC=off`.
Sources: doc/go1.19.md:151-164; doc/gc-guide.html:643-645

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `<name>+auto` form sets a starting default, for example `go1.21.3+auto`. The `toolchain` directive declares a suggested toolchain, and its version cannot be lower than the `go` directive's. The `go` line itself declares the minimum required Go version.
Sources: doc/toolchain.md:52-56; doc/toolchain.md:127-143; ref/mod.md:629-631

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the go command looks for a CPU profile named `default.pgo` in the main package's directory and uses it if it is there. `-pgo=off` turns PGO off, and `-pgo=/path` points to a specific profile.
Sources: doc/go1.21.md:181-186; doc/pgo.md:55-65

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the Postgres `pq` driver requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/prepared-statements.md:9

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-78

## go-15
Answer: The reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also describes a `toolchain` directive elsewhere.
Sources: ref/mod.md:397-398; ref/mod.md:629

## go-16
Answer: It tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. If a proxy finds modules but none of them contain the package, it reports an error instead of moving on. From Go 1.15: after a comma, the next proxy is tried only on a 404 or 410 response; after a pipe `|`, it is tried after any error.
Sources: ref/mod.md:303-311; doc/go1.15.md:107-112

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:435-450

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:105-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName` (for example `go test -fuzz FuzzFoo`). The `-fuzz` flag takes a regex that must match a single fuzz test. By default, the package's other tests run before fuzzing starts. Fuzzing keeps going until an input fails or you cancel it (Ctrl^C). Plain `go test` runs the fuzz test only against its seed corpus, like a unit test. The docs recommend a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-105

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django or Ruby on Rails; the closest is a tutorial on building a web service with Gin.
Sources: none (searches for "Django Rails" and "deploy" found nothing relevant)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning are not mentioned anywhere in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs do not cover machine learning or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does and how to set it (the `GOGC` variable, `SetGCPercent`, or `GOGC=off`), and it uses 100 in an example. It never says 100 is the default.
Sources: doc/gc-guide.html:416-447; doc/gc-guide.html:480-492

## go-24
Answer: NOT DOCUMENTED. The docs say the default `GOPROXY` is `https://proxy.golang.org,direct` and that Go 1.13+ uses Google's module mirror by default. They give no count of modules served.
Sources: doc/go1.15.md:110-112; doc/go1.13.md:24-26