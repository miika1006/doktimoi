## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions; the `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a given piece of data.
Sources: doc/faq.md:1296-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in, along with `min` and `max`. `clear` deletes all elements from a map, and on a slice it zeroes all the elements. It does not remove them. Go 1.21 also added the matching `reflect.Value.Clear`.
Sources: doc/go1.21.md:38-51; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. The usual fix was to pass the value to the closure as an argument. In Go 1.22 each iteration creates new variables, which avoids accidental sharing.
Sources: doc/go1.22.md:24-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The runtime does not consider the "CPU requests" option. On all OSes, the runtime also periodically updates `GOMAXPROCS` when the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24, which fully supports generic (parameterised) type aliases. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It covers the Go heap and all other memory managed by the runtime, and it is respected even with `GOGC=off`. The environment variable that sets it (`GOMEMLIMIT`) does not appear in the passages I read.
Sources: doc/go1.19.md:147-181

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line's minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:6-60; doc/go1.21.md:167-176; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to enable PGO for that program. PGO was a preview in Go 1.20, and most programs see a 2–7% improvement.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs, and `SetConnMaxIdleTime` can release the extra connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149

## go-15
Answer: The lexical-elements section lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The documents are not consistent here. The go.mod grammar's Directive list also includes `tool` and `ignore`, and the reference documents a `toolchain` directive as well.
Sources: ref/mod.md:383-399; ref/mod.md:469-485; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` is a list of proxies. If an entry is followed by a comma, the go command moves on to the next source only after a 404 (Not Found) or 410 (Gone) response; any other error stops the lookup. If an entry is followed by a pipe (`|`), it moves on after any error, including timeouts. A proxy signals that it doesn't have a module by answering 404 or 410.
Sources: ref/mod.md:2895-2906; ref/mod.md:4470-4479

## go-17
Answer: 5 MiB. The GC work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings work for most cases. Optional flags include `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and they have no guidance on deploying Go services with them.
Sources: doc/devel/weekly.html; doc/jsonv2-migration.md; doc/gc-guide.html (search results only, not relevant)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: doc/faq.md; doc/devel/weekly.html (search results only, not relevant)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes in Go.
Sources: doc/tutorial/workspaces.md; doc/go1.25.md (search results only, not relevant)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses 100 in its examples, and says it can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`. It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) for public modules by default, but they give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; ref/mod.md:4736-4739; doc/go1.13.md:23-30