## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Pass shared values around on channels, so only one goroutine has access to a value at any given time. For example, you can structure the program so that only one goroutine at a time is responsible for a given piece of data. For simple low-level cases, mutexes and atomics are also available.
Sources: doc/faq.md:1297-1306; doc/effective_go.html:extracted-lines:1549-1555

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:923-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a for loop's variables were created once and updated on each iteration, so closures shared one variable (e.g., printing `c, c, c`). The old workarounds were to pass the variable as an argument or to write `v := v`. From Go 1.22, each iteration creates new variables. `vet` no longer reports such captures in files that require Go 1.22 or newer.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:24-38; doc/go1.22.md:129-143

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if GOMAXPROCS is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:95-121

## go-06
Answer: Go 1.17 benchmarks showed performance improvements of about 5%, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:372-381

## go-07
Answer: Use the prefix `0b` or `0B` (added in Go 1.13). Yes, digits can be grouped: since Go 1.13, the digits of any number literal can be separated with underscores, e.g. `0b_1010_0110` or `1_000_000`.
Sources: doc/go1.13.md:48-56; doc/go1.13.md:589-598

## go-08
Answer: Since Go 1.24. Go 1.23 only had a preview behind `GOEXPERIMENT=aliastypeparams`, which did not work across packages. Go 1.24 lets you turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25. Because of a compiler oversight, Go 1.24 checked for language version 1.23 instead. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later.
Sources: doc/go1.24.md:18-25; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-167

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line's strict minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:52-60; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21. `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. In Go 1.20, PGO was a preview, and `-pgo=auto` had to be requested explicitly with a single main package.
Sources: doc/go1.21.md:178-189; doc/go1.21.md:258-267; doc/go1.20.md:151-161

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders in prepared statements depend on the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-80

## go-15
Answer: The lexical elements section of the reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive in its own section.
Sources: ref/mod.md:395-398; ref/mod.md:627-637

## go-16
Answer: If the proxy finds no module for the package, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none contains the package, it reports an error. How it falls back depends on the separator:
- After a comma, it moves to the next source only on a 404 or 410 response; any other error is final.
- After a pipe, it moves on after any error, including timeouts.
Sources: ref/mod.md:294-312; ref/mod.md:2895-2906; ref/mod.md:4467-4482

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap + 1 MiB stacks + 1 MiB globals). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, followed by the module name, e.g. `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-58

## go-19
Answer: Run `go test -fuzz=Fuzz` in the package directory. Plain `go test` (or `go test -run=FuzzReverse`) only runs the seed inputs, without fuzzing. A failing input is written to `testdata/fuzz/...`, and you can re-run it with `go test -run=FuzzReverse/<id>`.
Sources: doc/tutorial/fuzz.md:291-336

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the module layout guide only says server projects vary a lot (protocols, deployments, containerization) and focuses on the Go parts.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear anywhere in the indexed documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing on training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with example values of 50, 100 and 200, and says it can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`, but never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The modules reference describes proxy.golang.org as the Go module mirror run by Google and the default first entry of `GOPROXY`, but gives no count of the modules it serves.
Sources: ref/mod.md:4502-4509; ref/mod.md:3755-3760