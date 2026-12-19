I answered all 24 questions from the docs. Six of them are partly or fully not covered: go-20 to go-24 have no answer, and for go-17 the GC guide only gives the example figures.

## go-01
Answer: No. Go has no `?:` (ternary) operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The language's designers had seen `?:` used too often to build very hard-to-read expressions. They consider the `if-else` form, though longer, clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Data races then cannot occur, by design. One way to do this is to structure the program so only one goroutine at a time is responsible for a given piece of data. The approach can be taken too far: a reference count, for example, may be better done with a mutex around an integer. As a high-level approach, though, controlling access with channels makes clear, correct programs easier to write.
Sources: doc/effective_go.html:2714-2731; doc/faq.md:1300-1310

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it sets all elements to zero. `reflect`'s `Value.Clear` was added to match.
Sources: doc/go1.21.md:46-50, 934-936

## go-04
Answer: Not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated by each iteration. In Go 1.22, each iteration creates new variables, to avoid accidental sharing bugs. Go 1.21 offered this only as a preview, through the LoopvarExperiment. In Go 1.22, `vet` stopped reporting closures that capture loop variables in files that use the new semantics.
Sources: doc/go1.22.md:26-34, 131-141; doc/go1.21.md:114-117

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also periodically updates `GOMAXPROCS` if the CPU count or the cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before Go 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:96-118

## go-06
Answer: In Go 1.17, programs ran about 5% faster and binaries were typically about 2% smaller. Go 1.17 enabled it for 64-bit x86 on Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 added 64-bit ARM (`arm64`), 64-bit PowerPC in both byte orders (`ppc64`, `ppc64le`) and `amd64` on all operating systems. On ARM and PowerPC the typical gain was 10% or more.
Sources: doc/go1.17.md:373-381; doc/go1.18.md:474-483

## go-07
Answer: The prefix is `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped. Underscores may separate the digits of any number literal, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-39, 54-57

## go-08
Answer: Since Go 1.24. Go 1.23 had only preview support, enabled with `GOEXPERIMENT=aliastypeparams`. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25. The draft Go 1.28 notes add a fix: the compiler had been checking for language version 1.23 by mistake. From Go 1.28, declaring a generic type alias requires `go 1.24` or later.
Sources: doc/go1.23.md:39-40; doc/go1.24.md:19-24; doc/go1.28.md:108-118

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. The equivalent function is `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works alongside `GOGC` and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:150-162

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which lets the go command switch toolchains. In standard toolchains this default is set in `$GOROOT/go.env`, and you can change it with `go env -w`. The `toolchain` directive declares a suggested toolchain. The go command may run it if the default toolchain is older than the suggested one. The `go` line, by contrast, sets the minimum required Go version.
Sources: doc/toolchain.md:47-57, 134-139, 208

## go-11
Answer: Yes, since Go 1.21. `go build` defaults to `-pgo=auto`: it finds a pprof CPU profile named `default.pgo` in the main package's directory and turns PGO on. `-pgo=off` disables it, and `-pgo=/path/to/profile` uses a specific file. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:52-71

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders depend on the database system and the driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta, and it carries no stability guarantees.
Sources: doc/modules/version-numbers.md:145-158

## go-15
Answer: The reference's lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The grammar and directive reference also define `toolchain`, `godebug`, `tool` and `ignore`. The `ignore` directive only applies in the main module.
Sources: ref/mod.md:396-398, 475-486, 617-950; doc/modules/gomod-ref.md:68-726

## go-16
Answer: It tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. If a proxy finds modules but none of them contain the package, that is an error and it does not move on. The separator controls fallback after errors. After a comma, the go command moves on only after a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it moves on after any error, including timeouts. `direct` means contact the version control system, and `off` means no network access.
Sources: ref/mod.md:294-311, 2895-2906

## go-17
Answer: 5 MiB. The new-memory amount is (live heap + GC roots) × GOGC/100 = (8 + 1 + 1) × 50% = 5 MiB, so the target heap is 13 MiB. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that only the live heap was counted. For comparison, GOGC 100 gives 10 MiB and GOGC 200 gives 20 MiB.
Sources: doc/gc-guide.html:430-450

## go-18
Answer: `go mod init`, run as `go mod init example/hello` in the tutorial.
Sources: doc/tutorial/getting-started.html:106-124

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, for example `go test -fuzz=Fuzz`. By default it keeps going until it finds a failing input or you cancel it (Ctrl-C). Add `-fuzztime` to limit the run, for example `-fuzztime 30s`. Plain `go test` without `-fuzz` runs the seed corpus only, like a unit test.
Sources: doc/security/fuzz/index.md:72-105; doc/tutorial/fuzz.md:305-322, 695-699

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django or Ruby on Rails. The only deployment-related advice is in the GC guide, about memory limits when deploying to containers.
Sources: none (searched all docs)

## go-21
Answer: NOT DOCUMENTED. The docs never mention Terraform or Ansible.
Sources: none (searched all docs)

## go-22
Answer: NOT DOCUMENTED. The docs never mention machine learning or blockchain.
Sources: none (searched all docs)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and works its examples with GOGC 100, 50 and 200, but never says which value is the default.
Sources: doc/gc-guide.html:415-450; doc/go1.19.md:150-162

## go-24
Answer: NOT DOCUMENTED. The docs describe proxy.golang.org only as a public, Google-run module mirror and give no count of modules.
Sources: doc/modules/managing-dependencies.md:551; ref/mod.md