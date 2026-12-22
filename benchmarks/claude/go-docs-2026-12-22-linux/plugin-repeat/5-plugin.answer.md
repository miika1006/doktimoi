The documents answer 18 of the 24 questions; the other six are not documented. The GC guide never states GOGC's default (go-23), it only shows examples using 100.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." The FAQ points to the "Share Memory By Communicating" code walk and its article for details.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The matching new method `reflect.Value.Clear` does the same.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated by each iteration, so closures shared them. In Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. The FAQ describes the older workaround: pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:24-32; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. On all operating systems, the runtime also updates GOMAXPROCS from time to time if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option; the "CPU requests" option is not considered. Both behaviours turn off automatically if GOMAXPROCS is set through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores (e.g. `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is "soft": the runtime does not guarantee to stay under it in every case.
Sources: doc/go1.19.md:147-154; doc/gc-guide.html:extracted-lines:139, 177

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `<name>+auto` form, e.g. `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod (or go.work) sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; doc/toolchain.md:20-46

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off, and `-pgo=/path` uses a specific profile. Before Go 1.21 the default was `-pgo=off`; in Go 1.20, `-pgo=auto` also required a single main package.
Sources: doc/go1.21.md:180-187, 260-268; doc/pgo.md:55-71; doc/go1.20.md:151-162

## go-12
Answer: By default an `sql.DB` keeps two idle connections. `DB.SetMaxIdleConns` changes this limit. Raising it can avoid frequent reconnects in programs with a lot of parallelism, and `DB.SetConnMaxIdleTime` can release the extra connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses a placeholder like `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-24; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A version with a pre-release suffix (e.g. `v1.5.0-beta`) is unstable and is not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`. Only a stable release guarantees backward compatibility.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:35-83

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. Each line of go.mod holds one directive: a keyword followed by arguments. (The toolchain doc also describes a `toolchain` line in go.mod, but this keyword list does not include it.)
Sources: ref/mod.md:339-353, 397-401

## go-16
Answer: If no modules are found at that `GOPROXY` entry, the go command tries the next entry in the list, and reports an error if no entries are left. If a proxy finds modules but none of them contain the package, an error is reported and it does not move on. If several modules contain the package, the one with the longest path is used.
Sources: ref/mod.md:303-316

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap + GC roots). Yes, the root set counts, but only as of Go 1.18; before that only the live heap was counted. Formula: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, e.g. `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag, e.g. `go test -fuzz={FuzzTestName}`, or `go test -fuzz=Fuzz` as in the tutorial. The default go command settings work for most fuzzing.
Sources: doc/security/fuzz/index.md:179-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and they have no guide to deploying a Go service with them.
Sources: doc/faq.md:1370-1404; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or provisioning infrastructure; the FAQ only names Docker and Kubernetes as cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219; doc/contribute.html:extracted-lines:101-103

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine-learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC can be set with the `GOGC` environment variable or `debug.SetGCPercent`, or set to `off`, and uses GOGC=100 in examples, but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-157, 531-565

## go-24
Answer: NOT DOCUMENTED. The documents say only that by default `GOPROXY` is `https://proxy.golang.org,direct`, a public Google-run proxy; they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:555-575; ref/mod.md:3656-3715