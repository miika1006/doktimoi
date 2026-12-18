All 24 answers are below. Five questions (go-20 to go-24) are not answered in the documents, and go-23 (the default value of GOGC) could also be checked further.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to build expressions that were very hard to read. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The new `reflect.Value.Clear` method does the same.
Sources: doc/go1.21.md:46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not from Go 1.22 on. Each loop iteration now creates new variables, so closures don't accidentally share them. Before 1.22, loop variables were created once and updated on each iteration. The fix then was to give each closure its own copy, for example by passing the variable as an argument to the closure. In Go 1.22 and later, vet no longer reports these references when a file requires Go 1.22 or newer (because of its go.mod or a build constraint).
Sources: doc/go1.22.md:26-34; doc/go1.22.md:129-143; doc/faq.md:1446-1518

## go-05
Answer: Starting with Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this limit generally matches the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Before 1.25, the default was `runtime.NumCPU`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, about 5% faster on benchmarks, with binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-403

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`). Yes, digits can be grouped with underscores (for example `0b_1010_0110`, `1_000_000`). An underscore may appear between any two digits, or between the prefix and the first digit. Both features arrived in Go 1.13.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. Setting `GOEXPERIMENT=noaliastypeparams` turns the feature off for now, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit applies even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. Its version can't be lower than the `go` directive. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176; ref/mod.md:629-637

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off, and `-pgo=/path` points to a different profile. Before 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:180-187; doc/pgo.md:55-71

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:10-26

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` is an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: According to the grammar: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The `toolchain` directive is also documented as a go.mod directive, although it is not in that grammar list.
Sources: ref/mod.md:471-495; ref/mod.md:629-650

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`. After a comma, the go command tries the next proxy only if it got a 404 (Not Found) or 410 (Gone) response. After a pipe (`|`), it tries the next proxy after any error. Other error statuses after a comma stop the fallback. The default `https://proxy.golang.org,direct` does not fall back to `direct` on errors.
Sources: doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:574-582; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). The formula is target heap = live heap + (live heap + GC roots) × GOGC/100, which gives a 13 MiB target. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path. In the tutorial that is `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial runs `FuzzReverse` with `-fuzz` set to the parameter `Fuzz`. The default settings work for most cases. Related options are `-fuzztime` and `-fuzzminimizetime`. Support was added in Go 1.18.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, how to set it (the `GOGC` environment variable or `SetGCPercent`) and gives examples with GOGC=100, but never states its default value.
Sources: doc/gc-guide.html:extracted-lines:93-175

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Go module mirror for public modules but give no count of modules served.
Sources: ref/mod.md:3507-3516; doc/modules/managing-dependencies.md:560-568