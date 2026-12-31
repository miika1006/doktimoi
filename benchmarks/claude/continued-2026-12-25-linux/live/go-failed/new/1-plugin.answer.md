## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the operator was left out because it was often used to build hard-to-read expressions, and that the `if`/`else` form, though longer, is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." In practice, structure the program so that only one goroutine at a time is responsible for a given piece of data, and pass shared values over channels. Effective Go adds that this can be taken too far: a reference count, for example, may be best done with a mutex around an integer.
Sources: doc/faq.md:1297-1310; doc/effective_go.html:extracted-lines:1549-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the equivalent through reflection.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before that, a for loop's variables were created once and updated on each iteration, so closures shared one variable. In Go 1.22, each iteration creates new variables, which avoids accidental sharing. `vet` no longer reports these captures in files that require Go 1.22 or newer (through go.mod or a per-file build constraint). Go 1.21 offered this change only as a preview (LoopvarExperiment). For older code, the FAQ's fix is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-36; doc/go1.22.md:133-143; doc/go1.21.md:115-119; doc/faq.md:1472-1498

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Later releases extended it:
- **Go 1.18:** arm64, ppc64/ppc64le, and amd64 on all operating systems, with 10% or more improvement on ARM64 and PowerPC64.
- **Go 1.19:** riscv64, with 10% or more improvement.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:472-483; doc/go1.19.md:64-67

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this came in Go 1.13. Yes, digits can be grouped: since Go 1.13, the digits of any number literal can be separated with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had a preview behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. The Go 1.28 notes add that declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:108-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-141

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which is shorthand for `local+auto` and enables toolchain switching. Standard toolchains set this default in `$GOROOT/go.env`; if that file is missing or doesn't set it, the go command assumes `local`. The `toolchain` directive in go.mod sets a suggested minimum toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/toolchain.md:127-146; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. The go command then looks for a file named `default.pgo` in the main package's directory and uses it if present. Before Go 1.21 the default was `-pgo=off`. You can turn PGO off with `-pgo=off`, or pass a path to a profile directly, such as `-pgo=/tmp/foo.pprof`; that path applies to all main packages in the build.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/pgo.md:55-71

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses a placeholder like `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone (alpha or beta) and carries no stability guarantees. Versions with a pre-release suffix are treated as unstable and are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section of the reference lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive, which declares a suggested Go toolchain.
Sources: ref/mod.md:395-401; ref/mod.md:627-637

## go-16
Answer: It tries the next entry in the `GOPROXY` list. If no entries are left, it reports an error. When proxies are separated by commas, it falls back only after a 404 (Not Found) or 410 (Gone) response, and all other errors stop the search. When they are separated by pipes (`|`), it falls back after any error, including timeouts.
Sources: ref/mod.md:303-316; ref/mod.md:4467-4485; doc/modules/managing-dependencies.md:574-589

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus stacks plus globals). Yes, the root set counts: the target is Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag, set to the parameter `Fuzz` (the tutorial uses this to run `FuzzReverse`). `-fuzztime` limits how long fuzzing runs; for example, `-fuzztime 10s` stops after 10 seconds if nothing has failed earlier. If an input fails, it is written to `testdata/fuzz/<FuzzTestName>`, and later `go test` runs use it even without `-fuzz`. Go 1.18 also added `-fuzzminimizetime`.
Sources: doc/tutorial/fuzz.md:304-343; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; they only touch on deployment in general, such as advice on using a memory limit for services deployed in containers.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:189-205

## go-21
Answer: NOT DOCUMENTED. A search for Terraform, Ansible and provisioning found nothing in the documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes in Go.
Sources: ref/mod.md:3780-3825; doc/security/threat-model.md:1-5

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does and that it is set with the `GOGC` environment variable or `SetGCPercent`, and its examples use a value of 100, but it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.9.md:291-296

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the public Google-run module mirror and the default first entry in `GOPROXY`, but they give no count of the modules it serves.
Sources: ref/mod.md:3077-3110; doc/modules/managing-dependencies.md:548-572; ref/mod.md:3866-3885
