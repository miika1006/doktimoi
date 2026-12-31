## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was often used to write very hard-to-read expressions. The longer `if-else` form is clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use goroutines and channels to coordinate. Effective Go adds that this can be taken too far: a reference count may be better done with a mutex around an integer. As a general approach, though, using channels to control access makes clear, correct programs easier to write.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Loop variables are now created anew for each iteration, so closures no longer share one variable. Before 1.22, every iteration used the same variable, so closures could all print the last value (for example `c, c, c`). The old fix was to pass the value to the closure as an argument. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports this kind of capture.
Sources: doc/faq.md:1446-1498; doc/go1.22.md:133-143

## go-05
Answer: This is new in Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. In Go 1.17 it was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`). Since Go 1.13, digits can be grouped with underscores (for example `1_000_000` or `0b_1010_0110`). An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview. In 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive (for example `toolchain go1.21.0`) declares a suggested minimum toolchain, which may be newer than the strict `go` line minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; ref/mod.md:629-650; doc/go1.21.md:155-176

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and, if it is there, uses it to enable PGO. In Go 1.20, PGO was a preview, `auto` had to be requested explicitly, and only a single main package could be given.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/go1.20.md:151-161

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, many use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements: for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-78; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section of the Modules Reference lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference separately documents a `toolchain` directive in go.mod.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: It moves on to the next entry in the `GOPROXY` list, depending on the separator. The go command contacts each proxy in turn until it gets a successful response or a terminal error. A 404 (Not Found) or 410 (Gone) means the module is not on that server. After a URL followed by a comma, it falls back to later sources only on 404 or 410. After a URL followed by a pipe (`|`), it falls back on any error, including timeouts. The list may also include `direct` or `off`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4464-4475

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello". The argument is the module path; the tutorial uses `example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. By default fuzzing keeps running until it finds a failing input or you cancel it (for example with Ctrl^C). The go command offers more settings, documented in the cmd/go docs.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-191; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the module layout guide only says server projects vary widely and focuses on the parts written in Go.
Sources: doc/modules/layout.md:253-259; doc/faq.md

## go-21
Answer: NOT DOCUMENTED. Searches for Terraform, Ansible and provisioning found nothing in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found nothing on training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and uses GOGC=100 in its examples (and says `GOGC=off` disables the GC), but none of the passages found say what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-111; doc/gc-guide.html:extracted-lines:151-157

## go-24
Answer: NOT DOCUMENTED. The documents describe what a module proxy is and how the go command downloads from it, but give no count of the modules the public proxy serves.
Sources: ref/mod.md:4736-4739; doc/modules/managing-source.md:26-45