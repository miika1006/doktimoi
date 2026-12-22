## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. The docs add that this can be taken too far: a reference count may be best done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes correct programs easier to write.
Sources: doc/effective_go.html:2715-2733; doc/faq.md:1306; doc/tutorial/getting-started.html:285

## go-03
Answer: Go 1.21 added the `clear` built-in, alongside `min` and `max`. It deletes all elements from a map, and on a slice it zeroes all elements.
Sources: doc/go1.21.md:36-50

## go-04
Answer: Not since Go 1.22. Each loop iteration now creates new variables, so closures no longer share one loop variable. Before 1.22, a variable was created once and updated by each iteration, so closures shared it (for example, printing `c, c, c`). The fix then was to pass the variable as an argument to the closure or to redeclare it with `v := v`. `go vet` could help detect this.
Sources: doc/go1.22.md:26-32; doc/faq.md:1444-1518

## go-05
Answer: Since Go 1.25 on Linux, the runtime considers the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option; the "CPU requests" option is not considered. On all operating systems, the runtime also periodically updates `GOMAXPROCS` if the number of CPUs or the cgroup limit changes. Both behaviours are disabled if `GOMAXPROCS` is set through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems; on 64-bit ARM and PowerPC the typical improvement was 10% or more.
Sources: doc/go1.17.md:371-381; doc/go1.18.md:472-483

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Go 1.24. Go 1.23 had preview support only. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in 1.25. Go 1.28 notes that, because of an oversight, the compiler had checked for language version 1.23. From Go 1.28, declaring a generic alias requires language version `go 1.24` or later.
Sources: doc/go1.24.md:19-25; doc/go1.23.md:39; doc/go1.28.md:108-120

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:148-165

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on toolchain switching; it is shorthand for `local+auto` and is set in `$GOROOT/go.env`. The `toolchain` directive declares a suggested toolchain. If it is omitted, it is implied from the `go` line; for example, `go 1.21.0` implies `toolchain go1.21.0`. The `go` line itself is the minimum required Go version.
Sources: doc/toolchain.md:52-57, 134-146, 208, 221

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. `go build` automatically uses a pprof CPU profile named `default.pgo` in the main package's directory. `-pgo=off` disables PGO, and `-pgo=/path/to/profile` uses a different file; such a path applies to every main package in the build.
Sources: doc/pgo.md:53-68; doc/go1.21.md:179-185, 258-268

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with significant parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and "carries no stability guarantees". A v1+ version signals stability except for its pre-release versions.
Sources: doc/modules/version-numbers.md:72-78, 145-158, 206-208

## go-15
Answer: The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The rest of the reference is inconsistent with that list:
- The grammar (`Directive = ...`) also includes `tool` and `ignore`, but leaves out `toolchain` and `godebug`.
- Separate directive sections exist for all ten: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace` and `retract`. gomod-ref.md documents the same ten.
Sources: ref/mod.md:381-398, 469-484, 497-882 (directive headings); doc/modules/gomod-ref.md:68-718 (section headings)

## go-16
Answer: `GOPROXY` is a list of proxies. For each entry, the `go` command requests the latest version of every module path that might provide the package. If no module is found, it tries the next entry, and if none are left it reports an error. If modules are found but none contains the package, it reports an error instead of moving on. Fallback also depends on the separator:
- After a comma, it falls back only on a 404 or 410 response.
- After a pipe (`|`), it falls back on any error, including timeouts.
Sources: ref/mod.md:294-328, 2886-2905

## go-17
Answer: 5 MiB. The formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100, which gives 50% of 10 MiB of work. Yes, the root set counts: stacks and globals are included, but only since Go 1.18; before that only the live heap counted. At GOGC 100 the same example gives 10 MiB, for a total heap of 18 MiB.
Sources: doc/gc-guide.html:430-453

## go-18
Answer: `go mod init`, given the module path; the tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-127

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the flag takes a regex matching a single fuzz test. Without `-fuzz`, `go test` runs only the seed corpus, as a unit test. All other tests in the package run before fuzzing starts. Fuzzing runs indefinitely until it finds a failure unless you set `-fuzztime`; you can also stop it with Ctrl-C. Other flags:
- `-fuzzminimizetime` defaults to 60s.
- `-parallel` defaults to `$GOMAXPROCS`.
- To re-run a failing input: `go test -run=FuzzFoo/<id>`.
Sources: doc/security/fuzz/index.md:74-89, 164-197; doc/tutorial/fuzz.md:300-316, 674-680

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, or deploying with them.
Sources: grep of doc/ and ref/ for "django" and "rails" (no matches)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or provisioning infrastructure.
Sources: grep of doc/ and ref/ for "terraform" and "ansible" (no matches)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or blockchain nodes.
Sources: grep of doc/ and ref/ for "machine learning" and "blockchain" (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide never states the default value outright. It explains the GOGC formula with examples at 50, 100 and 200, says it is set with the `GOGC` environment variable or `SetGCPercent`, and says `GOGC=off` disables the GC.
Sources: doc/gc-guide.html:416-493; doc/go1.19.md:148-165

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org only as a public module mirror operated by Google, with no count of the modules it serves.
Sources: ref/mod.md:3880-3881; doc/modules/managing-dependencies.md:551