## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers had seen `?:` used too often to build impenetrably complex expressions, and that a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use channels to control access. Effective Go adds that the idea can be taken too far: a reference count may be better done with a mutex around an integer.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect` method `Value.Clear`.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same loop variable, so closures shared it; a goroutine could print `c, c, c` instead of `a, b, c`. The old workarounds were to pass the value as an argument to the closure or to write `v := v`. From Go 1.22, loop variables are created anew for each iteration. `vet` no longer reports these references in files that require Go 1.22 or newer, through go.mod or a build constraint. Go 1.21 offered this change only as a preview.
Sources: doc/faq.md:1446-1518; doc/go1.22.md:133-143; doc/go1.21.md:115-119

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates GOMAXPROCS periodically when the CPU count or cgroup limit changes. Both behaviours turn off if GOMAXPROCS is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only a preview, enabled with `GOEXPERIMENT=aliastypeparams` and not usable across package boundaries. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory managed by the runtime. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching. Standard toolchains set this in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:155-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the go command uses a file named `default.pgo` in the main package's directory if one exists. `-pgo=off` turns PGO off, and `-pgo=<path>` uses a specific profile. In Go 1.20 PGO was only a preview and required the flag.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/pgo.md:61-65

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. Examples use `?`, but the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-78; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:395-401; ref/mod.md:629-650

## go-16
Answer: GOPROXY is a list of proxies, and the go command tries each in order until it gets a successful response or a terminal error. A proxy signals that it doesn't have a module with 404 (Not Found) or 410 (Gone). If the URL is followed by a comma, the go command falls back to the next source only after a 404 or 410. If it is followed by a pipe (`|`), it falls back after any error, including timeouts. With the default `https://proxy.golang.org,direct`, it then connects directly to the repository.
Sources: ref/mod.md:2895-2906; ref/mod.md:4464-4473; ref/mod.md:3868-3877

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts, via the formula target = live heap + (live heap + GC roots) × GOGC/100. This is true only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. By default it runs until it finds a failing input or you cancel it (for example with Ctrl-C). Other flags such as `-fuzztime` and `-fuzzminimizetime` are available.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-191; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails are not mentioned anywhere; the module layout guide says only that server projects vary widely in deployment and containerization.
Sources: doc/modules/layout.md:253-259

## go-21
Answer: NOT DOCUMENTED. A search found no mention of Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Neither machine-learning training nor blockchain nodes appear in the documents.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide says GOGC is set with the `GOGC` environment variable or `SetGCPercent`, that `GOGC=off` turns the GC off, and gives examples at GOGC 100, but it never states the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say proxy.golang.org is the default, Google-run public module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-572; ref/mod.md:3507-3516
