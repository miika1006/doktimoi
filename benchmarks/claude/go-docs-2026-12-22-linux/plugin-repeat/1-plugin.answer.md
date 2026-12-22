Here are the answers to all 24 questions. 19 are answered from the documents; 5 are not documented (go-20 to go-24).

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The designers left `?:` out because it was often used to write hard-to-read expressions, and they judged the longer `if-else` form to be clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The matching reflect method is `reflect.Value.Clear`.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated on each iteration. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. For older behaviour, the FAQ suggests passing the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is the Go 1.25 behaviour:
- On Linux, the runtime looks at the CPU bandwidth limit of the cgroup the process runs in. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option.
- On all OSes, the runtime periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes.
- Both behaviours turn off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.

The Kubernetes "CPU requests" option is not considered.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Later, in Go 1.19, the riscv64 port also began passing arguments and results in registers, with typical gains of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.19.md:64-67

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias may be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` does the same in code. The limit is respected even with `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod (or go.work) sets a suggested minimum toolchain, which may be newer than the `go` line's minimum. If there is no `toolchain` line, an implicit `toolchain goV` is assumed, where V comes from the `go` line.
Sources: doc/toolchain.md:47-60, 134-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21 (it was a preview in 1.20). PGO is on by default for binaries that have a `default.pgo` profile in the main package directory.
Sources: doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. The examples use `?`, but the pq driver for Postgres uses a form like `$1`.
Sources: doc/database/sql-injection.md:10-33; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and "carries no stability guarantees".
Sources: doc/modules/version-numbers.md:74-78

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398, 339-353

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package. If the proxy finds no such modules, the go command tries the next `GOPROXY` entry. If no entries are left, it reports an error. If modules are found but none contains the package, it reports an error. A proxy signals that a module is unavailable with 404 or 410. Any other error status stops the fallback to later entries.
Sources: ref/mod.md:303-311, 4467-4473, 3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1 MiB). The formula is new heap = (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only since Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, e.g. `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag: `go test -fuzz={FuzzTestName}`. The tutorial uses `-fuzz=Fuzz`. The default go command settings should work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails don't appear in the documents; the only deployment-related advice found is the GC guide's note against using the memory limit in an environment you don't control.
Sources: doc/faq.md; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning don't appear in the indexed documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models, and "blockchain" doesn't appear in them.
Sources: doc/faq.md; doc/go1.25.md

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (`GOGC` variable or `SetGCPercent`) and `GOGC=off`, and its examples use 100, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119, 157

## go-24
Answer: NOT DOCUMENTED. The documents say that by default Go tools download modules from proxy.golang.org (a public Google-run mirror) or directly from the repository, but give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3713-3740