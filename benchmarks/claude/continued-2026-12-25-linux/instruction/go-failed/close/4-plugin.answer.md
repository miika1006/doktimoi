## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions, and the longer `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a given piece of data, and use channels to control access. Effective Go adds that this can be taken too far: reference counts may be better done with a mutex around an integer variable.
Sources: doc/faq.md:1297-1312; doc/effective_go.html:extracted-lines:1557-1559

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, every iteration used the same loop variable, so closures shared it; for example, goroutines could print `c, c, c`. The old workarounds were to pass the variable as an argument or to write `v := v`. In Go 1.22, loop variables are created anew for each iteration, and `vet` no longer reports such captures in files that require Go 1.22 or newer (set by go.mod or a build constraint). Go 1.21 only had this as a preview (LoopvarExperiment).
Sources: doc/faq.md:1444-1518; doc/go1.22.md:133-143; doc/go1.21.md:115-119

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` manually (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: About 5% faster, with binaries typically about 2% smaller (Go 1.17 benchmarks). It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. This came in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support, behind `GOEXPERIMENT=aliastypeparams`. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. The environment variable is `GOMEMLIMIT`; the equivalent API is `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables automatic toolchain switching. Standard toolchains set this in `$GOROOT/go.env`; if that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive suggests a minimum toolchain, which may be newer than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:155-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off, and you can pass an explicit profile path instead. In Go 1.20, PGO was a preview, and `-pgo=auto` required a single main package.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/pgo.md:61-65; doc/go1.20.md:151-161

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. The examples use `?`, but the pq driver for Postgres uses a form like `$1`.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) marks an alpha or beta milestone and carries no stability guarantees. Versions with a pre-release suffix count as unstable and are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-83; ref/mod.md:130-133

## go-15
Answer: The lexical reference lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. Elsewhere the docs also document a `toolchain` directive in go.mod.
Sources: ref/mod.md:395-401; ref/mod.md:629-650

## go-16
Answer: `GOPROXY` holds a list of proxies, and the go command tries each one in order until it gets a successful response or a terminal error. A proxy signals that it doesn't have a module with a 404 (Not Found) or 410 (Gone) response. If that proxy's URL is followed by a comma, the go command falls back to later sources only after a 404 or 410. If it is followed by a pipe (`|`), it falls back after any error, including timeouts. The default `https://proxy.golang.org,direct` falls back to a direct connection when the mirror doesn't have the module.
Sources: ref/mod.md:2895-2906; ref/mod.md:4460-4475; ref/mod.md:4502-4509

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1), from the formula target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init`, which the tutorial runs as `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `-fuzz=Fuzz`. By default it runs until it finds a failing input or you cancel it, for example with Ctrl^C. Other flags include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:179-191; doc/tutorial/fuzz.md:304-319; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails. The closest material is a tutorial on writing a RESTful web service with Go and the Gin framework.
Sources: doc/tutorial/web-service-gin.md:1-16; doc/faq.md:1370-1404

## go-21
Answer: NOT DOCUMENTED. The documents have no matches for Terraform, Ansible or provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or running blockchain nodes.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, and that `GOGC=off` turns the GC off. Its examples use values such as 100, but none of the passages found states the default.
Sources: doc/gc-guide.html:extracted-lines:93-111; doc/gc-guide.html:extracted-lines:151-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the Google-run public module mirror the go command uses by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-558; ref/mod.md:3507-3516
