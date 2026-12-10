## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1520-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values over channels so that only one goroutine has access to a value at any time. The guide notes this can be taken too far: a reference count, for example, may be better done with a mutex around an integer.
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1283-1312

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear`.
Sources: doc/go1.21.md:36-83; doc/go1.21.md:923-948

## go-04
Answer: Not since Go 1.22. Before Go 1.22, every iteration used the same variable, so closures shared it; the workaround was to pass it as an argument or write `v := v`. Since Go 1.22, each iteration creates a new loop variable. For files that require Go 1.22 or newer, `vet` no longer reports these references.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:129-143

## go-05
Answer: From Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit; in Kubernetes this generally corresponds to the "CPU limit" option. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the limit changes. The Kubernetes "CPU requests" option is ignored. Both behaviours are turned off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`), or with `GODEBUG` `containermaxprocs=0` / `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: About 5% faster in benchmarks, with binaries typically about 2% smaller (Go 1.17). It was enabled on Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:371-416

## go-07
Answer: `0b` or `0B` (e.g. `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, e.g. `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit. The `go.mod` file must specify language version 1.13 or higher.
Sources: doc/go1.13.md:32-73

## go-08
Answer: Since Go 1.24. A type alias can then be parameterized like a defined type. In 1.24 it can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:18-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-193

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, set in `$GOROOT/go.env` of standard toolchains. If that file is missing or sets no default, the go command assumes `local`. The `toolchain` directive in `go.mod` (e.g. `toolchain go1.21.0`) declares a suggested toolchain. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:191-214; ref/mod.md:627-650

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if it is there. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:178-210; doc/go1.21.md:258-279; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. `DB.SetMaxIdleConns` changes the limit.
Sources: doc/database/manage-connections.md:43-67

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the `pq` driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:1-12; doc/database/sql-injection.md:1-48

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a pre-release milestone (alpha or beta) and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:35-83; doc/modules/version-numbers.md:146-149

## go-15
Answer: The lexical section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The EBNF grammar in the same document also includes `tool` and `ignore` directives, and a separate section defines the `toolchain` directive.
Sources: ref/mod.md:381-416; ref/mod.md:469-510; ref/mod.md:627-650

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command falls back to the next source only on a 404 (Not Found) or 410 (Gone) response; other errors are terminal. After a pipe, it falls back on any error, including timeouts. By default it tries proxy.golang.org first, then a direct download from the repository (`GOPROXY="https://proxy.golang.org,direct"`).
Sources: ref/mod.md:2879-2913; doc/modules/managing-dependencies.md:548-604

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Formula: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`. Without `-fuzz`, `go test` (or `go test -run=FuzzReverse`) only runs the seed inputs.
Sources: doc/tutorial/fuzz.md:291-310

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes; "blockchain" does not appear, and the "machine learning" search returned only unrelated passages.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (`GOGC` environment variable or `SetGCPercent`) and `GOGC=off`, and uses GOGC=100 in its examples, but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module mirror run by Google and the default first entry in `GOPROXY`, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-604; doc/go1.13.md:16-30; ref/mod.md:3919-3963