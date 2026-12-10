Searches are done; here are all 24 answers. The documents don't cover four of them: go-20, go-21, go-22 and go-24. They also don't state GOGC's default value (go-23).

## go-01
Answer: No. Go has no `?:` (ternary) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. Go's designers had seen `?:` used too often to build very hard-to-read expressions, and the `if-else` form, though longer, is clearer. A language needs only one conditional control-flow construct.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any time. This prevents data races by design. The approach can be taken too far: a reference count may be best done with a mutex around an integer variable.
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1283-1312

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear`.
Sources: doc/go1.21.md:36-83; doc/go1.21.md:923-948

## go-04
Answer: No, as of Go 1.22. Before Go 1.22 every iteration used the same variable, so closures shared it (the usual workaround was `v := v` or passing the value as an argument). Go 1.22 creates a new variable for each iteration. For files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these references.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:129-143

## go-05
Answer: From Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours are turned off if `GOMAXPROCS` is set through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed performance improvements of about 5% and a typical binary size reduction of about 2%. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-416

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits or between the prefix and the first digit. The go.mod language version must be at least 1.13.
Sources: doc/go1.13.md:32-73

## go-08
Answer: Since Go 1.24. A type alias can be parameterized like a defined type. The feature could be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-193

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. Standard toolchains set it in `$GOROOT/go.env`. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in go.mod (for example `toolchain go1.21.0`) declares a suggested toolchain. It cannot be lower than the `go` version, and it only has an effect in the main module when the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:191-214; ref/mod.md:627-650

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command uses a file named `default.pgo` in the main package's directory if one is present. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:178-210; doc/go1.21.md:258-279; doc/go1.20.md:141-169

## go-12
Answer: By default an `sql.DB` keeps two idle connections. Change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-67

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:30-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (for example `vx.x.x-beta.2`) carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:35-83; ref/mod.md:105-133

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The reference also documents the `toolchain`, `godebug`, `tool` (since Go 1.24) and `ignore` directives. The grammar's `Directive` list includes Tool and Ignore.
Sources: ref/mod.md:381-400; ref/mod.md:469-495; ref/mod.md:627-677; ref/mod.md:725-782

## go-16
Answer: It depends on the separator after the proxy URL in `GOPROXY`. After a comma, the go command falls back to the next URL only on a 404 or 410 response, which means the module is not available there; any other error is terminal. After a pipe (`|`), it falls back on any error, including timeouts. The default is `https://proxy.golang.org,direct`, which falls back to `direct` when the mirror doesn't have the module.
Sources: ref/mod.md:4463-4505; doc/go1.15.md:98-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that GOGC counted only the live heap. Formula: Target heap = Live heap + (Live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`. The tutorial uses `go test -fuzz=Fuzz`. The `-fuzz` value is a regex that must match a single fuzz test. Other tests in the package run first by default. `-fuzztime` (for example `-fuzztime 10s`) limits how long fuzzing runs. Plain `go test` runs only the seed corpus, like a unit test. Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:72-93; doc/tutorial/fuzz.md:304-312

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails at all.
Sources: none

## go-21
Answer: NOT DOCUMENTED. No document mentions Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents have nothing on training machine-learning models, and "blockchain" appears nowhere.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, can be `off`, and uses 100 in its examples, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the go command uses the Go module mirror proxy.golang.org for public modules by default, but they give no number of modules it serves.
Sources: ref/mod.md:3489-3522; doc/go1.13.md:16-30