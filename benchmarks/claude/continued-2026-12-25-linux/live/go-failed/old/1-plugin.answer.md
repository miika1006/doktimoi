## go-01
Answer: No. Go has no ternary operator (`?:`). Write an if-else instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Effective Go adds that the approach can be taken too far: a reference count may be better done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes clear, correct programs easier to write.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before Go 1.22, a for loop created its variables once and updated them on each iteration, so closures shared one variable. The FAQ's fixes for that are to pass the variable as an argument or to write `v := v`. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. As a result, `vet` no longer reports these captures in code that requires Go 1.22 or newer (set by go.mod or a per-file build constraint). Go 1.21 had only a preview of this change (LoopvarExperiment).
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1446-1454; doc/faq.md:1481-1518; doc/go1.21.md:115-119

## go-05
Answer: This is the Go 1.25 behaviour:
- **Linux:** the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option.
- **All OSes:** the runtime periodically updates `GOMAXPROCS` when the logical CPU count or the cgroup limit changes.

The "CPU requests" option is not considered. Both behaviours turn off automatically if you set `GOMAXPROCS` through the environment variable or `runtime.GOMAXPROCS`. You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced the register-based convention. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled only on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). A separate change in Go 1.19 added register-based passing on `riscv64`, with typical improvements of 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.19.md:64-67

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this arrived in Go 1.13. Yes, digits can be grouped: the digits of any number literal can be separated with underscores (for example `1_000_000` or `0b_1010_0110`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In Go 1.24 you can still disable the feature with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams`, and it did not work across package boundaries.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-141

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which is shorthand for `local+auto` and enables toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-226; doc/go1.21.md:155-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. In that mode the go command looks for a file named `default.pgo` in the main package's directory and uses it if present. Use `-pgo=off` to disable PGO, or `-pgo=/path/to/profile` to pass a different profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:180-186; doc/pgo.md:55-71

## go-12
Answer: By default a `sql.DB` keeps two idle connections at any given moment. You can change this limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary with the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees. The modules reference says versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive in go.mod, which that keyword list leaves out.
Sources: ref/mod.md:397-398; ref/mod.md:627-637

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`:
- **Comma:** the go command moves to the next proxy only after a 404 (Not Found) or 410 (Gone) response. Any other error is terminal.
- **Pipe (`|`):** it moves to the next source after any error, including timeouts.

With the default `https://proxy.golang.org,direct`, the go command contacts the Go module mirror first and falls back to a direct connection if the mirror does not have the module.
Sources: ref/mod.md:2895-2907; ref/mod.md:4467-4482; ref/mod.md:4502-4506; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (8 MiB live heap plus 1 MiB of stacks plus 1 MiB of globals). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, followed by the module name. The tutorial's example is `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag set to the fuzz test's name pattern; the tutorial uses `-fuzz=Fuzz` to run `FuzzReverse`. Add `-fuzztime` (for example `-fuzztime 10s`) to limit how long fuzzing runs. If an input fails, it is written to the seed corpus under `testdata/fuzz/<FuzzTestName>`. That input then runs on later `go test` runs even without `-fuzz`.
Sources: doc/tutorial/fuzz.md:304-319; doc/tutorial/fuzz.md:338-343

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears in the docs; the module-layout guide only notes that Go is a common choice for servers and focuses on the Go parts of such projects.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the indexed documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs contain nothing about training machine-learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with example values (100, 50, 200), says you set it with the `GOGC` environment variable or `SetGCPercent`, and says `GOGC=off` disables the GC, but none of the passages found says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-111; doc/gc-guide.html:extracted-lines:157

## go-24
Answer: NOT DOCUMENTED. The docs say proxy.golang.org is a public, Google-run module mirror and the default first entry in `GOPROXY`, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516
