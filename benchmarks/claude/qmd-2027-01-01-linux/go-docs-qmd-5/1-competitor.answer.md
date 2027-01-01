Sources could be found for 19 of the 24 questions. Five are marked NOT DOCUMENTED: go-20 to go-24.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. It was left out because its designers had seen it used too often to build hard-to-read expressions, and the longer `if`/`else` form is clearer. A language needs only one conditional control-flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." In practice, use goroutines and channels so that only one goroutine at a time is responsible for a particular piece of data. Low-level tools such as mutexes are still fine for small-scale jobs like reference counts or guaranteeing small-scale mutual exclusion, and large programs often use both approaches.
Sources: doc/faq.md:1295-1312; doc/effective_go.html:2726-2727

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it sets all elements to zero. Go 1.21 also added a matching `reflect.Value.Clear`.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:934-938

## go-04
Answer: Not since Go 1.22. Before 1.22, every loop iteration reused the same variable, so closures shared it (for example, goroutines could print `c, c, c`). The workarounds were passing the value as an argument or writing `v := v` inside the loop. Go 1.22 creates a new variable for each iteration, which removes the problem. `go vet` can help catch the old issue.
Sources: doc/faq.md:1444-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all operating systems the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes.

Both behaviours turn off if `GOMAXPROCS` is set by hand, either with the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs (`runtime.NumCPU`).
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled only on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-392

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`); this was added in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:32-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams` and limited to use within one package. The draft Go 1.28 notes say that, by an oversight, the compiler checked for language version 1.23 instead of 1.24.
Sources: doc/go1.24.md:21-24; doc/go1.23.md:39-42; doc/go1.28.md:112-115

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-164; doc/gc-guide.html:643-646

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. A variant, `<name>+auto`, sets the starting default toolchain. The `toolchain` directive in go.mod declares a suggested toolchain. Its version cannot be lower than the `go` directive's version, and it only takes effect when the module is the main module and the default toolchain is older. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:13-38, 52-62; ref/mod.md:627-639

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and, if it finds one, uses it to enable PGO. The profile should be a CPU pprof profile. PGO itself has been available since Go 1.20, using the `-pgo` flag with a path to the profile.
Sources: doc/go1.21.md:180-186; doc/pgo.md:53-56; doc/go1.20.md:153-156

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`; raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:7

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Any version with a pre-release suffix counts as unstable and isn't subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-78; ref/mod.md:130-133

## go-15
Answer: The go.mod reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-398; ref/mod.md:627-631

## go-16
Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry in the list; if none are left, it reports an error. If modules are found but none contain the package, it reports an error instead. For entries separated by commas, it moves on only after a 404 or 410 response. For entries separated by a pipe (`|`), it moves on after any error.
Sources: ref/mod.md:303-324; doc/go1.15.md:106-109

## go-17
Answer: 5 MiB, because the target is live heap + (live heap + GC roots) × GOGC/100, so 50% of the 10 MiB of work. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that GOGC counted only the live heap. For comparison, GOGC 100 gives 10 MiB (18 MiB total heap) and GOGC 200 gives 20 MiB.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init`, given the module path; in the tutorial that is `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-124

## go-19
Answer: Run `go test` with the `-fuzz` flag and a regex that matches a single fuzz test. By default, all other tests in the package run first. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it. It should run on a platform with coverage instrumentation (currently AMD64 and ARM64). Running `go test` without `-fuzz` tests only the seed corpus.
Sources: doc/security/fuzz/index.md:78-93; doc/tutorial/fuzz.md:293

## go-20
Answer: NOT DOCUMENTED. Searching for Django, Rails and deployment found nothing in the corpus.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The corpus doesn't mention Terraform or Ansible; the FAQ only notes that Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED. Searches for machine learning, neural networks and blockchain found nothing in the corpus.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the formula, worked examples at GOGC values of 50, 100 and 200, and `GOGC=off`, but never states the default value.
Sources: doc/gc-guide.html:416-493

## go-24
Answer: NOT DOCUMENTED. The documents say Go tools download from proxy.golang.org, a public Google-run module mirror, by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:551-562; doc/go1.13.md:24-27