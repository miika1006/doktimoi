All 24 questions are answered below. Five aren't covered by the documents: go-20, go-21, go-22, go-23 and go-24. For go-15 the documents disagree with each other, and the answer explains how.

## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1541

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any time. You can also structure the program so that only one goroutine at a time is responsible for a given piece of data. The guideline can be taken too far: for small-scale cases such as reference counts, a mutex around an integer may be best.
Sources: doc/effective_go.html:2715-2734; doc/faq.md:1295-1310

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Before that, a for loop's variables were created once and updated on each iteration, so closures shared them. Since Go 1.22 each iteration creates new variables, which prevents accidental sharing. The FAQ calls the old behaviour a mistake in retrospect.
Sources: doc/go1.22.md:26-33; doc/faq.md:1514-1518

## go-05
Answer: Go 1.25 changed this. On Linux, the runtime takes into account the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit; in Kubernetes this generally corresponds to the "CPU limit" option. On all operating systems, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. The Kubernetes "CPU requests" option is ignored. Both behaviours turn off if you set GOMAXPROCS yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`, respectively.
Sources: doc/go1.25.md:94-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to arm64, ppc64 and ppc64le, and to amd64 on all operating systems. On ARM64 and PowerPC64 it typically gave 10% or more.
Sources: doc/go1.17.md:372-381; doc/go1.18.md:472-483

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams` and limited to use within a single package.
Sources: doc/go1.24.md:19-25; doc/go1.23.md:39-41

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-168

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. Standard toolchains set it in `$GOROOT/go.env`; if that file is missing or doesn't set a value, `local` is assumed. The `toolchain` directive in go.mod suggests a toolchain. It cannot be lower than the `go` version, and it only has an effect in the main module when the default toolchain is older. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:13-31,52; doc/toolchain.md:208-212; ref/mod.md:627-638

## go-11
Answer: Yes. By default (`-pgo=auto`), `go build` detects a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on. `-pgo=off` disables it, and `-pgo=/path/to/profile` uses a different profile file.
Sources: doc/pgo.md:53-65

## go-12
Answer: Two by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees. Pre-release versions sort before the matching release, so `v1.2.3-pre` comes before `v1.2.3`.
Sources: doc/modules/version-numbers.md:74-78,145-157; ref/mod.md:117-120

## go-15
Answer: The reference's lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, the same reference also defines `toolchain`, `godebug`, `tool` and `ignore` directives, and its grammar includes Tool and Ignore directives.
Sources: ref/mod.md:397-398,474-485; ref/mod.md:627,652,725,754 (directive section headings)

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and if no entries are left it reports an error. If modules are found but none of them contain the package, it reports an error without moving on. Fallback depends on the separator. After a comma, the go command falls back only on a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it falls back on any error, including timeouts.
Sources: ref/mod.md:293-328; ref/mod.md:2896-2906

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (8 + 1 + 1). Yes, the root set counts: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:430-454

## go-18
Answer: `go mod init`, used in the tutorial as `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-124

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where `-fuzz` takes a regex that matches a single fuzz test. All other tests in the package run first. Fuzzing runs until it finds a failing input or you cancel it (for example with Ctrl-C). Useful flags:
- `-fuzztime` limits the run; by default fuzzing runs indefinitely.
- `-fuzzminimizetime` defaults to 60 seconds; set it to 0 to turn minimization off.
- `-parallel` defaults to `$GOMAXPROCS`.

Without `-fuzz`, `go test` just runs the seed corpus as a unit test.
Sources: doc/security/fuzz/index.md:72-90,180-200; doc/tutorial/fuzz.md:306-322

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails is mentioned anywhere in the corpus.
Sources: none (searched the whole corpus)

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible is mentioned anywhere in the corpus.
Sources: none (searched the whole corpus)

## go-22
Answer: NOT DOCUMENTED. Neither machine learning nor blockchain nodes are mentioned anywhere in the corpus.
Sources: none (searched the whole corpus)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, uses 100 in its examples, and lets `GOGC=off` turn off the GC, but it never states a default value.
Sources: doc/gc-guide.html:416-493

## go-24
Answer: NOT DOCUMENTED. The module reference describes the `GOPROXY` protocol and proxy setups but gives no count of the modules the public proxy serves.
Sources: ref/mod.md:293-328, 2886-2906