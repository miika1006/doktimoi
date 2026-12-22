## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines by communicating, for example over channels, rather than having them share memory directly.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map. On a slice it zeroes all the elements. `reflect.Value.Clear` was added to match it.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: No, not from Go 1.22 onward. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. The FAQ describes the older fix: pass the variable to the closure as an argument, or create a new variable on each iteration.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`); this was added in Go 1.13. Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` is the equivalent function. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which enables automatic toolchain switching. In `go.mod` (or `go.work`), the `go` line sets the minimum required Go version. The `toolchain` line sets a preferred toolchain, and it takes precedence over the `go` line when the go command chooses which toolchain to use.
Sources: doc/toolchain.md:6-46, 47-60

## go-11
Answer: Yes, from Go 1.21 (it was a preview in Go 1.20). PGO is on by default for binaries that have a `default.pgo` profile in the main package directory.
Sources: doc/go1.21.md:260-268

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary with the DBMS and driver. For example, the pq driver for Postgres takes a form such as `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix such as `-beta.2` counts as unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. The go command contacts each proxy in order until it gets a successful response or a terminal error. A proxy signals that it doesn't have a module with a 404 or 410 response. After a comma, the go command moves to the next URL only on a 404 or 410; any other error is terminal. After a pipe, it moves to the next source on any error, including timeouts. With the default configuration, it first contacts the Go module mirror and falls back to a direct connection if the mirror doesn't have the module.
Sources: ref/mod.md:4467-4481, 4503-4505

## go-17
Answer: 5 MiB. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Here that is 50% of 10 MiB of work. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Use `go test` with the `-fuzz` flag: `go test -fuzz={FuzzTestName}`. The tutorial runs it with the parameter `Fuzz`. The docs say the default settings should work for most fuzzing use cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django or Ruby on Rails. The closest material is a tutorial on writing a RESTful web service in Go with the Gin framework.
Sources: doc/faq.md; doc/tutorial/web-service-gin.md:6-7; doc/index.html:extracted-lines:25

## go-21
Answer: NOT DOCUMENTED. A search for Terraform, Ansible and provisioning found nothing in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. A search for machine learning model training and blockchain nodes returned only unrelated passages.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The passages I found don't state the default value. The GC guide shows examples with GOGC set to 100, 50 and 200, and says `GOGC=off` turns the collector off (unless the memory limit applies).
Sources: doc/gc-guide.html:extracted-lines:95-111

## go-24
Answer: NOT DOCUMENTED. The docs give no count. They only say the go command downloads public modules from the Go module mirror (proxy.golang.org) by default and falls back to version control for private modules, or when the mirror refuses to serve a public package.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553