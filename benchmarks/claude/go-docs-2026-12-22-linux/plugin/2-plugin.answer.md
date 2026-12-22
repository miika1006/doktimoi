## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated by each iteration. In Go 1.22 each iteration creates new variables, to avoid accidental sharing bugs. For the older behaviour, the FAQ's fix is to create a new variable each iteration, for example by passing the variable as an argument to the closure.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviours turn off if you set `GOMAXPROCS` manually (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24. In that release the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the `go` line's minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview and `auto` had to be specified explicitly.
Sources: doc/go1.21.md:178-187, 260-268; doc/go1.20.md:151-163

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (for example `v1.5.0-beta`) is unstable and has no compatibility requirements, so it may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:70-75

## go-15
Answer: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The lexical-elements section lists only these six, but the same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-401, 629-650

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of each module path that could provide the package. If no module is found, it tries the next entry in the `GOPROXY` list, and if no entries are left it reports an error. If modules are found but none contains the package, it reports an error. It moves on to the next proxy only after a 404 (Not Found) or 410 (Gone) response; any other error status stops the search.
Sources: ref/mod.md:303-311, 4467-4473, 3713-3740

## go-17
Answer: 5 MiB. GOGC 50 gives 50% of the 10 MiB of GC work (live heap plus roots). Yes, the root set (stacks and globals) counts: target heap = live heap + (live heap + GC roots) × GOGC/100. This has been so only since Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init` with the module path. In the tutorial that is `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test` with the `-fuzz` flag, for example `go test -fuzz={FuzzTestName}`. In the tutorial the command is run with `-fuzz` set to `Fuzz` to fuzz `FuzzReverse`. The default go command settings work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails. The closest is the GC guide's advice not to use the memory limit when deploying to an execution environment you don't control.
Sources: doc/faq.md; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. The index has no mention of Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Searches found nothing on machine learning or blockchain nodes in the documentation.
Sources: doc/faq.md:2040-2060

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default GOGC value. It explains GOGC through examples with 50, 100 and 200, and says GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:extracted-lines:93-111

## go-24
Answer: NOT DOCUMENTED. The documents give no count. They only say Go tools download modules by default from proxy.golang.org, a public Google-run module mirror, or directly from the module's repository.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:4736-4739