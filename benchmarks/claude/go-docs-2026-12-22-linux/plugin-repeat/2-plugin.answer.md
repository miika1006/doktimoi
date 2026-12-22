## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." The FAQ also points to the "Share Memory By Communicating" code walk and article for details.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: Not since Go 1.22. Before that release, a `for` loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. For the older behaviour, the FAQ's workaround is to create a new variable per iteration, for example by passing the variable as an argument to the closure.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is a Go 1.25 change. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit generally corresponds to the "CPU limit" option; the runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours turn off automatically if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about a 5% performance improvement and about a 2% smaller binary size. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores (for example `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24: a type alias can be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 added the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even with `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `go` line in go.mod sets the minimum required Go version. The `toolchain` line sets a preferred toolchain, and it takes precedence over the `go` line when the go command chooses which toolchain to run. The form `<name>+auto` (for example `go1.21.3+auto`) sets the starting default toolchain while still allowing a switch to a newer one.
Sources: doc/toolchain.md:20-60

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the go command uses a file named `default.pgo` in the main package's directory if one exists. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:178-187, 260-268; doc/pgo.md:55-71

## go-12
Answer: By default, `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`. An idle connection stays in the pool until it is needed unless you also set `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and are not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: According to the go.mod grammar, the directives are `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The grammar's directive list does not include `toolchain`, but toolchain.md describes a `toolchain` line in go.mod.
Sources: ref/mod.md:469-495; doc/toolchain.md:35-39

## go-16
Answer: The go command tries each proxy in the `GOPROXY` list in order until it gets a successful response or a terminal error. If a proxy is followed by a comma, the command moves on to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. With a comma separator, any other error is printed and the command does not fall back.
Sources: ref/mod.md:2895-2906, 4466-4473, 3931-3935

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, followed by the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz FuzzFoo`, using the name of your fuzz target. `go test` also has `-fuzztime` and `-fuzzminimizetime` options (added in Go 1.18), and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:104-114; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Searches for Django, Ruby or Rails found nothing in the documents.
Sources: doc/faq.md; doc/jsonv2-migration.md; doc/gc-guide.html (searched, no relevant match)

## go-21
Answer: NOT DOCUMENTED. Searches for Terraform or Ansible found nothing in the documents.
Sources: doc/faq.md; doc/devel/weekly.html (searched, no relevant match)

## go-22
Answer: NOT DOCUMENTED. Searches found no documentation on machine-learning training or blockchain nodes; the closest result only points to the Go Wiki for other resources.
Sources: doc/faq.md; doc/index.html:extracted-lines:273-277; doc/tutorial/workspaces.md

## go-23
Answer: NOT DOCUMENTED. None of the passages I read states a default GOGC value. The GC guide uses GOGC values of 100, 50 and 200 as examples, says GOGC is set through the `GOGC` environment variable or `runtime/debug.SetGCPercent`, and says `GOGC=off` turns off the GC (unless the memory limit applies).
Sources: doc/gc-guide.html:extracted-lines:93-127; doc/go1.9.md:281-305

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Go module mirror for public modules but do not say how many modules it serves.
Sources: ref/mod.md:3491-3522, 4736-4739; doc/go1.13.md:23-30