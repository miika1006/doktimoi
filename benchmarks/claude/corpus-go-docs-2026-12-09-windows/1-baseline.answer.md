## go-01
Answer: No. Go has no ternary operator (`?:`). Write an if/else instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because it was often used to build very hard-to-read expressions, and Go needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to a value at any time. The documents note this can be taken too far: reference counts, for example, may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:2716-2731; doc/faq.md:1296-1310

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and on a slice it zeroes all elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Each iteration of a "for" loop now creates new variables, which avoids accidental sharing bugs; before 1.22 the variables were created once and updated by each iteration. Go 1.21 offered this only as a preview (the LoopvarExperiment).
Sources: doc/go1.22.md:26-32, 131-141; doc/go1.21.md:113-117

## go-05
Answer: From Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this generally corresponds to the "CPU limit" option. The runtime also updates GOMAXPROCS periodically, on all OSes, when the CPU count or the cgroup limit changes. The Kubernetes "CPU requests" option is ignored. Both behaviours turn off if GOMAXPROCS is set through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Benchmarks showed about 5% better performance and binaries about 2% smaller. Go 1.17 enabled it for 64-bit x86 on Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems.
Sources: doc/go1.17.md:373-381; doc/go1.18.md:474-481

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:38-39, 55-57

## go-08
Answer: Since Go 1.24; Go 1.23 had only preview support. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, a setting planned for removal in Go 1.25. Because of an oversight, the compiler checked for language version 1.23 instead of 1.24. From Go 1.28, declaring a generic type alias requires language version go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39; doc/go1.28.md:110-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. It works together with GOGC.
Sources: doc/go1.19.md:150-161

## go-10
Answer: The default is `GOTOOLCHAIN=auto` (shorthand for `local+auto`), set in `$GOROOT/go.env` in standard toolchains. The `toolchain` directive declares a suggested toolchain. The go command may run that toolchain if the default one is older. If the `toolchain` line is missing, it is treated as `toolchain goV`, where V comes from the `go` line.
Sources: doc/toolchain.md:52-60, 134-146, 208-222

## go-11
Answer: Yes, in effect. By default `go build` uses `-pgo=auto`: it detects a `default.pgo` file (a pprof CPU profile) in the main package's directory and enables PGO when one is there. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific profile, which then applies to all main packages.
Sources: doc/pgo.md:53-67

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the Postgres pq driver uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The go.mod reference documents `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract` and `ignore`. The lexical section of ref/mod.md still lists only `module`, `go`, `require`, `replace`, `exclude` and `retract` as keywords, although it describes `toolchain`, `godebug`, `tool` and `ignore` directives elsewhere. The `tool` directive is available since Go 1.24.
Sources: doc/modules/gomod-ref.md:68-718 (section headings); ref/mod.md:397-398, 627-756

## go-16
Answer: It depends on the separator in `GOPROXY`. After a comma, the go command tries the next source only if the proxy returns 404 (Not Found) or 410 (Gone). After a pipe (`|`), it tries the next source after any error, including timeouts. With a comma, any other error stops the lookup. The list can end with `direct` (fetch from version control) or `off`.
Sources: ref/mod.md:2888-2906, 3727-3737

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB made up of live heap plus roots. Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. Roots are included only as of Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName` (the tutorial uses `go test -fuzz=Fuzz`). Optional flags include `-fuzztime` (total time or iterations; runs indefinitely by default, e.g. `-fuzztime 30s`) and `-fuzzminimizetime` (default 60 s; `0` turns minimization off).
Sources: doc/security/fuzz/index.md:179-197; doc/tutorial/fuzz.md:309, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the closest material is a tutorial on building a web service with Gin.
Sources: none (searched all docs for Django|Rails)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none (searched all docs for Terraform|Ansible)

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about machine learning or blockchain nodes.
Sources: none (searched all docs for machine learning|blockchain)

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and uses GOGC=100 in its examples, but it does not say what the default value is.
Sources: doc/gc-guide.html:416-447; doc/go1.9.md:295-296; doc/go1.18.md:455; doc/go1.21.md:249, 1007

## go-24
Answer: NOT DOCUMENTED. The documents describe the GOPROXY protocol and fallback behaviour but never say how many modules the public proxy serves.
Sources: ref/mod.md (searched for module counts and statistics)