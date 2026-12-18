Answers to the 24 questions. All but four are answered by the docs. go-20, go-21, go-22 and go-24 are not covered, and go-23 is only described, not given as a number.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was often used to write impenetrably complex expressions. The `if`/`else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release also added `reflect.Value.Clear` to match.
Sources: doc/go1.21.md:36-51; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. The fix then was to pass the value as an argument to the closure. From Go 1.22, each iteration creates new variables. `vet` no longer reports such references in files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint.
Sources: doc/go1.22.md:30-32; doc/go1.22.md:129-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: From Go 1.25, on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. Earlier versions used `runtime.NumCPU` instead. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit corresponds to the "CPU limit" option. The "CPU requests" option is not considered.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 added the register-based calling convention. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix `0b` or `0B` makes a binary literal, for example `0b1011`; this was added in Go 1.13. Digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. In 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works alongside `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. Standard toolchains set this in `$GOROOT/go.env`, but repackaged toolchains may change it. The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line requires. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-209; ref/mod.md:629-650; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization when building that program. In Go 1.20, PGO was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Any version with a pre-release suffix is unstable and has no compatibility requirement; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a `toolchain` directive in a separate section.
Sources: ref/mod.md:397-401; ref/mod.md:629-650

## go-16
Answer: It moves to the next entry in `GOPROXY` if the proxy returns 404 (Not Found) or 410 (Gone) and the URL is followed by a comma. Any other error is treated as final. If the URL is followed by a pipe (`|`), it falls back after any error, including timeouts. With the default `https://proxy.golang.org,direct`, it tries Google's module mirror first, then connects directly to the repository if the mirror doesn't have the module.
Sources: ref/mod.md:4465-4510; ref/mod.md:2895-2906

## go-17
Answer: 5 MiB: 50% of the 10 MiB of work (live heap plus roots). Yes, the root set counts, but only from Go 1.18. Before that, GOGC counted only the live heap. The general formula is new heap memory = (live heap + GC roots) × GOGC / 100.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-18
Answer: `go mod init`, given the module path; the tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, where the `-fuzz` value is a regex matching a single fuzz test. By default, all other tests in the package run before fuzzing starts. Fuzzing can run indefinitely if it finds no errors, so you decide how long to run it. Running `go test` without `-fuzz` only runs the seed inputs. Fuzz tests must be in `*_test.go` files.
Sources: doc/security/fuzz/index.md:81-89; doc/security/fuzz/index.md:184-189; doc/security/fuzz/index.md:43; doc/tutorial/fuzz.md:293-302

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django or Ruby on Rails; the only deployment-related passages are general cautions, such as on memory limits and on using generics in production.
Sources: doc/gc-guide.html:extracted-lines:203-209; doc/go1.18.md:36-43

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning don't appear anywhere in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs say nothing about training machine learning models or running blockchain nodes; the only related mention is that module zip files shouldn't include large assets like "models".
Sources: ref/mod.md:3595-3606

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works (set with the `GOGC` environment variable or `SetGCPercent`, turned off with `GOGC=off`) and uses GOGC=100 in its examples, but never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The docs describe proxy.golang.org as the default public Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:4500-4510