Questions go-20, go-21, go-22 and go-24 aren't answered in the docs, and go-23 is only partly covered. The rest are answered below with citations.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write expressions that are very hard to read; the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than having them share variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it sets all elements to zero. The matching `reflect.Value.Clear` method was added in the same release.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, a `for` loop's variables were created once and updated on every iteration, so closures shared them. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. For the older behaviour, the FAQ suggests creating a new variable per iteration, for example by passing `v` to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, it becomes the default `GOMAXPROCS`. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: The change came in Go 1.17. Benchmarks showed programs running about 5% faster, with binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011` (supported since Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. In Go 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a toolchain to use, which may be newer than the strict minimum set by the `go` line. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The suggested version cannot be lower than the `go` version.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650; doc/go1.21.md:133-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. In that mode the go command looks for a file named `default.pgo` in the main package's directory and uses it if it exists. Before Go 1.21 the default was `-pgo=off`. Use `-pgo=off` to turn PGO off, or `-pgo=<path>` to give an explicit profile. An explicit path applies to every main package in the build.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes this limit. By default an idle connection stays in the pool until it is needed again; `SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the database and driver. The examples use `?`, but the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is unstable and carries no stability guarantees. Versions with a pre-release suffix don't have to be compatible: for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-77

## go-15
Answer: The "Lexical elements" section of the reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive (for example `toolchain go1.21.0`).
Sources: ref/mod.md:397-398; ref/mod.md:339-379; ref/mod.md:629-650

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command moves to the next source only if the proxy answers 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. The default is `https://proxy.golang.org,direct`, so on a 404 or 410 from proxy.golang.org the go command connects directly to the version control system. With a comma, any other error is printed and nothing else is tried.
Sources: ref/mod.md:2895-2906; ref/mod.md:3755-3759; ref/mod.md:3931-3935

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts, but only since Go 1.18; before that GOGC counted only the live heap. The formula is: new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-18
Answer: `go mod init` followed by the module path, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial uses `go test -fuzz=Fuzz`. The default go command settings should work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django, Ruby or Rails, and they don't cover deploying with those frameworks.
Sources: doc/faq.md:1370-1404 (search hits checked); doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform, Ansible or provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs don't cover blockchain nodes or training machine learning models. The closest they come is pointing to the Go Wiki's Learn page for more learning resources.
Sources: doc/index.html:extracted-lines:273-277; doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default; it uses GOGC=100 as its example value and explains that `GOGC=off` turns the collector off.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.19.md:150-166

## go-24
Answer: NOT DOCUMENTED. The docs say proxy.golang.org is a public module proxy run by Google and is the `GOPROXY` default, but they give no count of the modules it serves.
Sources: ref/mod.md:3875-3887; ref/mod.md:3755-3759