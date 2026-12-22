I answered all 24 questions from the supplied documents. Seven of them (go-20 to go-24, plus the "is it on by default" wording in go-11) needed care: five are not documented, and go-15 runs into a contradiction inside `ref/mod.md`.

## go-01
Answer: No. Go has no `?:` ternary operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at a time, and data races cannot occur by design. The approach can be taken too far: a reference count, for example, may be best done with a mutex around an integer. As a high-level approach, though, using channels to control access makes programs clearer and more correct.
Sources: doc/effective_go.html:2712-2733; doc/faq.md:1306-1308

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it sets all elements to zero.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a "for" loop were created once and updated on each iteration, so closures shared one variable. A common result was printing `c, c, c` instead of `a, b, c`. The workarounds were to pass the variable as an argument or write `v := v`. From Go 1.22, each iteration creates new variables, so closures no longer share them.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:26-32

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if `GOMAXPROCS` is set through the environment variable or `runtime.GOMAXPROCS`. You can also disable them with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:35-58

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support behind `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. Starting with Go 1.28, declaring a generic type alias requires language version go 1.24 or later. Earlier compilers wrongly checked for 1.23.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41; doc/go1.28.md:110-121

## go-09
Answer: Go 1.19. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:148-170

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which enables automatic toolchain switching. In standard toolchains this value comes from `$GOROOT/go.env`; if that file is missing or sets nothing, the go command assumes `local`. The `toolchain` directive suggests a toolchain. The `go` directive sets the minimum required Go version. If the `toolchain` line is omitted, it is treated as `toolchain go<V>`, where V is the version on the `go` line.
Sources: doc/toolchain.md:14-60, 134-148, 200-212

## go-11
Answer: Yes. The `-pgo` flag defaults to `-pgo=auto`, so `go build` automatically finds a CPU pprof profile named `default.pgo` in the main package directory of the binary and enables PGO. `-pgo=off` disables it, and `-pgo=/path/to/profile` uses a different profile.
Sources: doc/pgo.md:54-65

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:74-77, 145-158

## go-15
Answer: The documents disagree. The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. However, both references also document the directives `toolchain`, `godebug`, `tool` and `ignore`. The grammar's `Directive` rule lists `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`.
Sources: ref/mod.md:337-398, 477-484, 497-882; doc/modules/gomod-ref.md:68-718

## go-16
Answer: `GOPROXY` is a comma-separated list. For each module path that might provide the package, the go command asks the current proxy for its latest version. If no modules are found (for example, every request fails with 404 or 410), it tries the next entry in the list. If none remain, it reports an error. If modules are found but none contains the package, it reports an error instead of moving on.
Sources: ref/mod.md:294-328

## go-17
Answer: 5 MiB, which is 50% of 10 MiB (8 live heap + 1 stacks + 1 globals). The total heap footprint comes to 13 MiB. Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. The root set has been included only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, for example `go test -fuzz=Fuzz`. Useful options:
- `-fuzztime`: total time or iterations; runs indefinitely by default. Example: `-fuzztime 30s`.
- `-fuzzminimizetime`: time per minimization attempt; default 60 seconds.
- `-parallel`: number of fuzzing processes; default `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:180-200; doc/tutorial/fuzz.md:305-325, 695-699

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: searched the whole docs/ folder for "Django" and "Rails" (no matches)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: searched the whole docs/ folder for "Terraform" and "Ansible" (no matches)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning training or blockchain nodes.
Sources: searched the whole docs/ folder for "machine learning" and "blockchain" (no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, gives examples using GOGC=100, 50 and 200, and says it can be set with the `GOGC` variable or `SetGCPercent` (or `GOGC=off`), but it never states a default value.
Sources: doc/gc-guide.html:416-493; doc/go1.9.md, doc/go1.18.md, doc/go1.19.md, doc/go1.21.md (GOGC mentions)

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy run by Google and the default `GOPROXY` entry, but give no count of the modules it serves.
Sources: ref/mod.md:3756-3757, 3876-3881