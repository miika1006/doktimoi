## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. Go's designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The longer `if`/`else` form is clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." In other words, pass data between goroutines over channels rather than having them share variables.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated by each iteration, so closures shared them. From Go 1.22, each iteration creates new variables, to avoid accidental sharing bugs. With the older behaviour you had to bind the value yourself, for example by passing it to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25 on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered.

Both behaviours are turned off if `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binary sizes about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this was added in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict minimum set by the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory, and if it is there, uses it to enable PGO.
Sources: doc/go1.21.md:180-187; doc/go1.21.md:260-268; doc/pgo.md:55-59

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any time. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. The examples use `?`, but the pq driver for Postgres uses a form like `$1` instead.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix such as `-beta` is unstable, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The Lexical elements section of the go.mod reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The release notes describe two more directives: `toolchain` (added in Go 1.21) and `tool` (added in Go 1.24).
Sources: ref/mod.md:397-398; doc/go1.21.md:174-176; doc/go1.24.md:33-44

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`:
- **Comma:** the go command tries the next source only after a 404 (Not Found) or 410 (Gone) response. Any other error is terminal.
- **Pipe:** it tries the next source after any error, including timeouts.

The default, `https://proxy.golang.org,direct`, tries Google's module mirror first and then connects directly to the repository if the mirror doesn't have the module. It does not fall back after other errors.
Sources: ref/mod.md:2895-2906; ref/mod.md:4470-4505; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts, but only as of Go 1.18; before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` with the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings suit most cases. Further options include `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and they contain no guide for deploying with them.
Sources: doc/faq.md:371-395; doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found no material on training machine-learning models or running blockchain nodes; "blockchain" does not appear anywhere.
Sources: doc/faq.md:2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns the GC off. Its examples use a value of 100, but none of the passages I read call that the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe the public proxy (`proxy.golang.org`, run by Google) and its role as the default `GOPROXY`, but give no count of the modules it serves.
Sources: ref/mod.md:3868-3877; doc/modules/managing-dependencies.md:560-568; doc/go1.13.md:23-30