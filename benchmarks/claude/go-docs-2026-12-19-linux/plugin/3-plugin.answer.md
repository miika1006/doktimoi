Of the 24 questions, 19 are answered from the docs and 5 are not documented (go-20 to go-24). One answer goes past the docs: the docs never state GOGC's default, so go-23 is marked not documented even though the GC guide uses GOGC=100 as an example.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was too often used to write very hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; for a slice it sets all elements to zero.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration. From Go 1.22, each iteration creates new variables, which prevents accidental sharing. The new behaviour applies to code that requires Go 1.22 or newer (through go.mod or a per-file build constraint). For such files, `vet` no longer reports loop variables captured by function literals. In older code you had to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:24-33; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25 on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this usually matches the "CPU limit" setting. The "CPU requests" setting is ignored. On all operating systems the runtime also updates GOMAXPROCS periodically when the CPU count or the cgroup limit changes. Both behaviours turn off if you set GOMAXPROCS yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on Linux, macOS and Windows for 64-bit x86 (linux/amd64, darwin/amd64, windows/amd64). Adapter functions between the old and new conventions can add a very small overhead in two cases: calling assembly indirectly through a func value, and calling Go from assembly.
Sources: doc/go1.17.md:371-403

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24: a type alias can be parameterized like a defined type. In 1.24 it could still be turned off with `GOEXPERIMENT=noaliastypeparams`, a setting due to be removed in Go 1.25. From Go 1.28, declaring a generic type alias requires language version go 1.24 or later. Before that, a compiler oversight checked for 1.23.
Sources: doc/go1.24.md:18-25; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod (or go.work) suggests a toolchain. It only applies when the module is the main module and the default toolchain is older than the suggested one. It cannot name a version lower than the `go` directive. The `go` directive sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21, for binaries that have a `default.pgo` profile in the main package's directory. With `-pgo=auto`, the go command looks for `default.pgo` in that directory and uses it if present. `-pgo=<path>` names a profile file, and `-pgo=off` turns PGO off. When Go 1.20 introduced `-pgo=auto`, it required a single main package on the command line.
Sources: doc/go1.21.md:260-268; doc/go1.20.md:152-162

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and the driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (or major version 0) is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. Pre-release versions such as `-beta.2` carry no stability guarantees.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-78

## go-15
Answer: `module`, `go`, `toolchain`, `godebug`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The grammar's Directive list in ref/mod.md has eight of them; `toolchain` and `godebug` are documented as go.mod directives in separate sections.
Sources: ref/mod.md:471-495; ref/mod.md:629-677; doc/modules/gomod-ref.md:219-256

## go-16
Answer: GOPROXY is a list of proxies that the go command tries in order. If an entry is followed by a comma, the command moves to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. Any other error status after a comma is final and stops the fallback. The default is `https://proxy.golang.org,direct`, so after a 404 or 410 the command downloads directly from the repository.
Sources: ref/mod.md:2895-2906; ref/mod.md:3713-3740; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only from Go 1.18; before that only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. Plain `go test` runs fuzz tests only as unit tests, which is the default. Other fuzzing settings are documented in the cmd/go docs.
Sources: doc/security/fuzz/index.md:74-75; doc/security/fuzz/index.md:184-189

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents cover neither machine-learning model training nor blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (the `GOGC` environment variable or `SetGCPercent`) and `GOGC=off`, and uses 100 in examples, but never states the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror (proxy.golang.org) for public modules by default, but give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553