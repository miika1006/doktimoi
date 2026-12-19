I answered 19 of the 24 questions from the docs. Five are not documented: go-20, go-21, go-22, go-23 and go-24. Two answers need a caveat. For go-08, the Go 1.28 notes (`doc/go1.28.md`) correct a version check. For go-15, `ref/mod.md` gives two different keyword lists.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ explains that the designers left `?:` out because it was used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Structure the program so that only one goroutine at a time is responsible for a given piece of data, and pass it between goroutines using channels. Mutexes and similar primitives still suit small-scale cases like reference counts or mutual exclusion. Large programs often use both approaches.
Sources: doc/faq.md:1295-1312; doc/effective_go.html:2725-2726

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map. On a slice it zeroes all the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: Not since Go 1.22. Each iteration of a "for" loop now creates new variables, so closures no longer share one variable. Before Go 1.22 the variable was created once and updated each iteration. All closures then shared it, and goroutines could print `c, c, c`. The old workarounds were to pass the variable as an argument to the closure or to redeclare it with `v := v`, and `go vet` could catch the mistake.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, via the environment variable or `runtime.GOMAXPROCS`. You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17's register-based calling convention made benchmarked programs about 5% faster and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B` makes a binary integer literal, for example `0b1011`. This came in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support, behind `GOEXPERIMENT=aliastypeparams` and not across package boundaries. In Go 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting planned for removal in Go 1.25. The Go 1.28 notes add a correction: by mistake the compiler had checked for language version 1.23. From Go 1.28, declaring a generic alias requires language version `go 1.24` or later.
Sources: doc/go1.24.md:18-25; doc/go1.23.md:38-41; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with `GOGC`/`SetGCPercent`.
Sources: doc/go1.19.md:148-161

## go-10
Answer: Standard Go toolchains set `GOTOOLCHAIN=auto` (short for `local+auto`) in `$GOROOT/go.env`, though repackaged toolchains may change this. If `go.env` is missing or sets nothing, the go command assumes `GOTOOLCHAIN=local`. The `toolchain` directive in go.mod declares a suggested toolchain. If it is omitted, the module is treated as having `toolchain goV`, where V is the version on the `go` line. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:134-149, 204-222; ref/mod.md:627-650

## go-11
Answer: Yes. By default, `go build` uses `-pgo=auto`. It finds a pprof CPU profile named `default.pgo` in the main package directory of the binary and turns on PGO. `-pgo=off` disables PGO. `-pgo=/path/to/profile` uses a specific file, and that path applies to all main packages in the build.
Sources: doc/pgo.md:53-69

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising the limit can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees. You create one by adding a hyphen and an identifier after major.minor.patch.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The go.mod reference documents these directives: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract` and `ignore`. The lexical section of `ref/mod.md` gives a shorter list of allowed keywords: `module`, `go`, `require`, `replace`, `exclude`, `retract`. Its grammar adds `tool` and `ignore`, and separate sections define `toolchain` and `godebug`.
Sources: doc/modules/gomod-ref.md:68-718 (section headings); ref/mod.md:397-398, 477-485, 627-674

## go-16
Answer: The go command asks each proxy for every module path that might provide the package. If no modules are found, it moves to the next entry in the `GOPROXY` list, and reports an error when none are left. If modules are found but none contains the package, it reports an error. The separator controls fallback: after a comma, it falls back only on 404 or 410 responses; after a pipe, it falls back on any error, including timeouts.
Sources: ref/mod.md:303-328, 2888-2903

## go-17
Answer: 5 MiB. The root set counts: the target is Live heap + (Live heap + GC roots) × GOGC/100. Here that is (8 + 1 + 1) MiB × 50% = 5 MiB of new memory, which comes to 13 MiB in total. The root set has counted only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`. It prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the value is a regex that matches a single fuzz test. The tutorial uses `go test -fuzz=Fuzz`. Without `-fuzz`, `go test` runs the fuzz test only as a unit test against its seed corpus. By default, the other tests in the package run first, and fuzzing continues until an input fails or you stop it. Useful flags:
- `-fuzztime`: total time or number of runs (default: indefinitely).
- `-fuzzminimizetime`: default 60s; set it to 0 to turn off minimization.
- `-parallel`: number of fuzzing processes (default `$GOMAXPROCS`).

Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-93, 179-199; doc/tutorial/fuzz.md:304-317

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; the nearest topic is deploying web services into containers with a memory limit in the GC guide.
Sources: grep across all docs; doc/gc-guide.html:845

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible.
Sources: grep across all docs

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning, model training or blockchain nodes.
Sources: grep across all docs

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default GOGC; it uses 100 in examples and says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, and `GOGC=off` turns the GC off.
Sources: doc/gc-guide.html:416-493; doc/go1.18.md:446-455

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org only as a public module mirror run by Google, with no count of modules.
Sources: doc/modules/managing-dependencies.md:551; ref/mod.md (searched)