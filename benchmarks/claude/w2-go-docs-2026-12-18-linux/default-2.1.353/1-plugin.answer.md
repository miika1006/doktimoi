The documents answer 18 of the 24 questions. go-20 through go-24 are not documented. go-04 is answered by the FAQ's closures entry and the Go 1.22 release notes.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The language's designers had seen `?:` used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, the variables a `for` loop declares were created once and updated on each iteration, so closures shared them. The usual workaround was to pass the variable to the closure as an argument. Since Go 1.22, each iteration creates new variables, which avoids accidental sharing. `vet` no longer reports these references in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint).
Sources: doc/go1.22.md:26-32; doc/go1.22.md:129-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: This changed in Go 1.25. Before, the default was the number of logical CPUs. Now, on Linux, if the CPU bandwidth limit of the process's cgroup is lower than the number of logical CPUs, `GOMAXPROCS` defaults to that lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes.
Sources: doc/go1.25.md:100-121

## go-06
Answer: About 5% faster on benchmarks of representative Go packages and programs, with binaries about 2% smaller (Go 1.17). It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B`, for example `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works alongside GOGC and is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive suggests a minimum toolchain, which may be newer than the `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the `go` command uses it to build that program.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. Some use `?`, while the pq driver for Postgres uses `$1` instead.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: According to the lexical section: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The reference also documents a `toolchain` directive.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: If the proxy finds no module, the `go` command tries the next entry in the `GOPROXY` list, and reports an error when no entries are left. A proxy signals that a module is unavailable with a 404 or 410 response. After a comma, the next proxy is tried only on 404 or 410; after a pipe (`|`), it is tried on any error. If modules are found but none contains the package, an error is reported.
Sources: ref/mod.md:303-312; ref/mod.md:4470-4472; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. In the tutorial: `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag and a regex that matches a single fuzz test, for example `go test -fuzz=Fuzz`. By default, the package's other tests run before fuzzing starts. `-fuzztime`, for example `-fuzztime 10s`, limits how long fuzzing runs. Without `-fuzz`, `go test` (or `go test -run=FuzzReverse`) runs only the seed inputs. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:81-89; doc/security/fuzz/index.md:43; doc/tutorial/fuzz.md:293-330

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents cover neither training ML models nor running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The passages I found never state the default; the GC guide's examples use GOGC 100 but don't call it the default.
Sources: doc/gc-guide.html:extracted-lines:72-107

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy and give the default `GOPROXY` (`https://proxy.golang.org,direct`), but give no count of modules served.
Sources: ref/mod.md:4697-4743; doc/go1.15.md:102-111