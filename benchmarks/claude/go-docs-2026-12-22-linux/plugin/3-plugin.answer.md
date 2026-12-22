## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The longer `if-else` form is clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added the matching `reflect.Value.Clear`.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. The FAQ also describes the older workaround: pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, programs were about 5% faster on benchmarks, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic (parameterized) type aliases. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-171; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The `<name>+auto` form, e.g. `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod (new in Go 1.21) suggests a minimum toolchain, which may be newer than the strict `go` minimum.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the `go` command uses it to enable PGO for that program. (In Go 1.20, PGO was only a preview.)
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268

## go-12
Answer: Two. By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the `?` form is used in the examples, but the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` makes no stability guarantee; only the stable major release does. Versions with a pre-release suffix (or major version 0) are unstable and have no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:35-83; ref/mod.md:130-133

## go-15
Answer: The go.mod reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. Separately, the Go 1.21 notes mention a `toolchain` directive, which is not in that list.
Sources: ref/mod.md:397-398; doc/go1.21.md:174-176

## go-16
Answer: `GOPROXY` is a list of proxies that the go command tries in order. If a URL is followed by a comma, the command moves on to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. A list may end in `direct` (fetch from the repository) or `off`. Any other error ends the lookup, so a proxy can act as a gatekeeper (e.g. by answering 403).
Sources: ref/mod.md:2879-2906; ref/mod.md:4463-4472; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and GOGC 50 means 50% of that. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` creates it, with the module path as the argument. The tutorial uses `go mod init example/hello`, which outputs "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz` (or name the test, e.g. `go test -fuzz FuzzFoo`). Fuzzing runs until it finds a failing input unless you pass `-fuzztime`; by default it runs forever and you stop it with Ctrl-C. `-fuzzminimizetime` is also available, and `go clean -fuzzcache` clears the cache.
Sources: doc/tutorial/fuzz.md:668-679; doc/security/fuzz/index.md:104-114; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails, and they give no deployment guide for those frameworks.
Sources: doc/go1.12.md:112; doc/jsonv2-migration.md:248-255; doc/gc-guide.html

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes; the closest result is the FAQ and index pointing to the Go Wiki for more learning resources.
Sources: doc/faq.md:2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses GOGC=100 in its examples, and shows how to set it (`GOGC` env var, `SetGCPercent`, `GOGC=off`), but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public, Google-run module mirror that the go command uses by default for public modules, but they give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516; ref/mod.md:3713-3740