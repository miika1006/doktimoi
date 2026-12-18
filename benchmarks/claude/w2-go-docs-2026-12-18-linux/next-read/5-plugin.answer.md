All 24 are answered below. Six are not in the documents: go-20, go-21, go-22, go-23 (the default value of GOGC) and go-24.

## go-01
Answer: No. Go has no ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The language designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." Use goroutines and channels so that only one goroutine at a time is responsible for a piece of data. `sync` and `sync/atomic` are still fine for simple tasks such as reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements of a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:925-938

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared one variable. The workaround was to pass the variable as an argument or write `v := v`. From Go 1.22, each iteration creates new variables. This applies to files that require Go 1.22 or newer through go.mod or a build constraint, and `vet` no longer reports these captures in such files.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:133-143; doc/faq.md:1444-1518

## go-05
Answer: From Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. On all OSes, the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit usually corresponds to the "CPU limit" option; the "CPU requests" option is ignored. Both behaviors turn off if GOMAXPROCS is set manually, either with the environment variable or `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, a type alias can have type parameters like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` is the function equivalent. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. A `<name>+auto` form, such as `go1.21.3+auto`, sets the starting default. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the strict `go` minimum. If there is no `toolchain` line, it is taken to be `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:50-56; doc/toolchain.md:134-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/go1.20.md:153-163

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` makes no stability guarantees.
Sources: doc/modules/version-numbers.md:70-78, 146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: `module`, `go`, `toolchain`, `godebug`, `require`, `exclude`, `replace`, `retract`, `tool` and `ignore`. Only the `go` line was read in full: the grammar excerpt lists Module, Go, Tool, Ignore, Require, Exclude, Replace and Retract directives, and `toolchain` is documented in toolchain.md. `godebug` was not confirmed in the excerpts read.
Sources: ref/mod.md:471-495; doc/toolchain.md:134-146

## go-16
Answer: GOPROXY is a list of proxies. If a URL is followed by a comma, the go command moves to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. The list can also include `direct` or `off`.
Sources: ref/mod.md:2888-2906; ref/mod.md:4470-4473

## go-17
Answer: 5 MiB. The amount of work is 8 + 1 + 1 = 10 MiB, and GOGC 50 means 50% of that. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag and a pattern that matches a single fuzz test, for example `go test -fuzz=Fuzz`. By default, the package's other tests run before fuzzing starts. You choose how long to fuzz; `-fuzztime 10s` stops it after 10 seconds if nothing fails first. Running `go test` without `-fuzz` only runs the seed inputs.
Sources: doc/security/fuzz/index.md:81-89; doc/tutorial/fuzz.md:293-330

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents don't mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine-learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works, gives examples with GOGC set to 100, 50 and 200, and says `GOGC=off` turns the collector off, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.9.md:281-297

## go-24
Answer: NOT DOCUMENTED. The documents describe what a module proxy does and that modules can be downloaded from a repository or a proxy, but give no count of modules served.
Sources: ref/mod.md:4697-4743; doc/modules/developing.md:72-76