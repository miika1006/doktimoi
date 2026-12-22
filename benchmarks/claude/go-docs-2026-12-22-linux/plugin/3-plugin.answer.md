I've gathered enough evidence and am writing up the answers now.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." The FAQ points to the "Share Memory By Communicating" code walk and its article for details.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, variables declared by a "for" loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. For older code, the FAQ's workaround is to make a new variable per iteration, for example by passing the loop variable as an argument to the closure.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option. The runtime does not consider the "CPU requests" option. On all OSes, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviours are off if GOMAXPROCS is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: The Go 1.17 change showed about 5% better performance in benchmarks and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Separately, in Go 1.19 the riscv64 port gained register-based argument passing, with typical improvements of 10% or more.
Sources: doc/go1.17.md:371-383; doc/go1.19.md:64-67

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed for Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. The `<name>+auto` form, such as `go1.21.3+auto`, sets the default toolchain the decision starts from. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. If go.mod has no `toolchain` line, `go 1.21.0` is treated as if it said `toolchain go1.21.0`.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; doc/toolchain.md:145-149

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:55-56

## go-12
Answer: Two idle connections at any time by default. You can change the limit with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. Many examples use `?`, but the pq driver for Postgres uses a form like `$1` instead.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix such as `-beta` counts as unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The lexical elements section of the reference lists these as the allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other documents also describe a `toolchain` line in go.mod, which that list does not include.
Sources: ref/mod.md:397-398; ref/mod.md:339-353; doc/go1.21.md:167-176

## go-16
Answer: It depends on the separator after that proxy in the `GOPROXY` list. After a comma, the go command moves on to the next source only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. The list may also include `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:3726-3729

## go-17
Answer: 5 MiB. Yes, the root set counts: new memory = (live heap + GC roots) × GOGC/100 = (8+1+1) × 0.5. Roots have counted only since Go 1.18; before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, run inside the `hello` directory. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. By default, all other tests in the package run before fuzzing starts. Fuzzing then continues until it finds a failing input or you cancel it (Ctrl^C). Related flags are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache. Without `-fuzz`, fuzz tests run like unit tests on the seed corpus only. Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-114; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, or deploying with them.
Sources: doc/faq.md:371-395; doc/jsonv2-migration.md:248-255; doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear anywhere in the indexed documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning model training or blockchain nodes; the closest result is a general pointer to the Go Wiki for learning resources.
Sources: doc/faq.md:2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC=100 in its examples and gives the heap-target formula, but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the Google-run public module mirror that the go command uses by default, but they give no count of modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:18-30