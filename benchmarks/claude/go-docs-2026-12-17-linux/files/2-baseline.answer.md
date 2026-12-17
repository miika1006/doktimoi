I found answers for 20 of the 24 questions in the docs. Four are not covered: go-20, go-21, go-22 and go-24. One gap to note: for go-23 the docs only give example GOGC values and never state a default.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write impenetrably complex expressions, and the longer `if-else` form is clearer.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values on channels so that only one goroutine has access to a value at any given time. The docs also say this approach can be taken too far: something like a reference count may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:2715-2730; doc/faq.md:1295-1310

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; for a slice it zeroes all the elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Each iteration of a "for" loop now creates new variables, so closures no longer share the loop variable by accident. Before Go 1.22 the variables were created once and updated on each iteration, and the workaround was to write `v := v` inside the loop.
Sources: doc/go1.22.md:26-32; doc/faq.md:1446, 1505-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit; in Kubernetes this generally corresponds to the "CPU limit" option. On all OSes the runtime also updates GOMAXPROCS periodically when the CPU count or cgroup limit changes. The Kubernetes "CPU requests" option is not considered. Both behaviors turn off if GOMAXPROCS is set manually, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Benchmarks showed about 5% better performance and about 2% smaller binaries. In Go 1.17 it was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems.
Sources: doc/go1.17.md:370-380; doc/go1.18.md:474-481

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24 fully supports generic type aliases; Go 1.23 had only preview support behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 they could still be turned off with `GOEXPERIMENT=noaliastypeparams`. Since Go 1.28, declaring a generic type alias requires language version go 1.24 or later in go.mod.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39-40; doc/go1.28.md:110-120

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-166; doc/gc-guide.html:643

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching; standard toolchains set it in `$GOROOT/go.env`. If that file is missing or sets nothing, `local` is assumed. The `toolchain` directive (for example `toolchain go1.21.0`) declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line, by contrast, sets the minimum required Go version.
Sources: doc/toolchain.md:13-60, 200-212; doc/modules/gomod-ref.md:219-246

## go-11
Answer: Yes, since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. `go build` then looks for a pprof CPU profile named `default.pgo` in the main package's directory and uses it automatically. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a different file.
Sources: doc/pgo.md:54-65; doc/go1.21.md:178-186, 260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:22-24; doc/database/prepared-statements.md:9-12; doc/database/change-data.md:42-45

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The lexical section of the reference lists the keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The directive sections of the same reference also document `toolchain`, `godebug`, `tool` and `ignore`. (The grammar section lists the directives too, but leaves out `toolchain` and `godebug`.)
Sources: ref/mod.md:396-399, 469-483, 497-882; doc/modules/gomod-ref.md:68-612

## go-16
Answer: If no module is found at a proxy, the go command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. If modules are found but none contains the package, it reports an error. The separator decides when it falls back. After a comma, it moves on only after a 404 or 410 response. After a pipe (`|`), it moves on after any error, including timeouts.
Sources: ref/mod.md:293-327, 2895-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: the formula is Live heap + (Live heap + GC roots) × GOGC/100. The root set has been included only since Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:430-453

## go-18
Answer: `go mod init`, run as `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:104-124

## go-19
Answer: Run `go test -fuzz=FuzzTestName`; the tutorial uses `go test -fuzz=Fuzz`. Without `-fuzz`, `go test` only runs the seed corpus like a unit test. Fuzzing runs until it finds a failing input or you stop it (e.g. Ctrl-C), unless you limit it with `-fuzztime`, e.g. `-fuzztime 30s`. Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-100; doc/tutorial/fuzz.md:300-322, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; deployment only comes up in passing, for example containers in the GC guide.
Sources: grep over doc/ and ref/ for django, rails and deploy

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or provisioning infrastructure.
Sources: grep over doc/ and ref/ for terraform, ansible, provision and infrastructure

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes.
Sources: grep over doc/ and ref/ for "machine learning" and blockchain

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with the formula and example values (50, 100, 200), but never states the default.
Sources: doc/gc-guide.html:415-453; grep for GOGC across doc/

## go-24
Answer: NOT DOCUMENTED. The documents describe the proxy protocol and that `https://proxy.golang.org,direct` is the default GOPROXY, but give no count of modules served.
Sources: ref/mod.md:2881-2906; doc/go1.13.md:155