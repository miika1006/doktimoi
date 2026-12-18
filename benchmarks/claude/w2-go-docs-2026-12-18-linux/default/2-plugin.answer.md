I've finished searching. 20 of the 24 questions are answered in the docs. Four are not: the deployment/infrastructure topics (go-20, go-21, go-22) and the number of modules the public proxy serves (go-24). For go-23, the docs give no explicit default for GOGC.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was too often used to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines through channels rather than sharing variables.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22, which creates new loop variables on each iteration to avoid accidental sharing bugs. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so closures shared one variable. The workaround then was to pass the variable as an argument or write `v := v`. Since 1.22, `vet` no longer reports such references in files that require Go 1.22 or newer.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:129-143; doc/faq.md:1446-1518

## go-05
Answer: From Go 1.25 on Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower value. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-121

## go-06
Answer: It made programs about 5% faster and binaries about 2% smaller, measured on a representative set of Go packages and programs. Go 1.17 enabled it for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-382

## go-07
Answer: The prefix `0b` or `0B` marks a binary literal, for example `0b1011`. Since Go 1.13, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now the feature can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. The `GOMEMLIMIT` environment variable sets it, as does `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain, which cannot be older than the `go` line. It only has an effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-60; ref/mod.md:629-634

## go-11
Answer: Yes, since Go 1.21: `-pgo` defaults to `-pgo=auto`. The go command uses a file named `default.pgo` in the main package's directory, if one exists.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents `toolchain`, `godebug` and `ignore` directives in go.mod.
Sources: ref/mod.md:397-398; ref/mod.md:629-634; ref/mod.md:654-677; ref/mod.md:756-782

## go-16
Answer: The go command tries the proxies in `GOPROXY` in order. If a proxy URL is followed by a comma, it moves to the next proxy only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error. Any other error status from a comma-separated proxy stops the fallback. The default is `https://proxy.golang.org,direct`.
Sources: doc/go1.15.md:102-111; ref/mod.md:4470-4472; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. The work is 10 MiB (8 + 1 + 1), and GOGC 50 means 50% of that. The root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default settings work for most cases. Other settings are documented in the `cmd/go` package docs.
Sources: doc/security/fuzz/index.md:181-189

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear anywhere in the docs.
Sources: doc/faq.md (searched); doc/gc-guide.html (searched)

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear anywhere in the docs.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs do not mention blockchain, and the searches found nothing on machine-learning training.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with worked examples (GOGC = 100, 50, 200) and the target-heap formula, but it does not state a default value.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The docs only say that the default `GOPROXY` points to a public Google-run proxy (`https://proxy.golang.org`) followed by `direct`.
Sources: doc/modules/managing-dependencies.md:560-568