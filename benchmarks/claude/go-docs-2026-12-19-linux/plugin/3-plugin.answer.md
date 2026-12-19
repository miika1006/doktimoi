## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because it was often used to write impenetrably complex expressions. The `if`/`else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. The FAQ describes the older workaround: pass the variable to the closure as an argument.
Sources: doc/go1.22.md:25-33; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25, on Linux. If the cgroup CPU bandwidth limit of the process's cgroup is lower than the number of logical CPUs, `GOMAXPROCS` defaults to that lower limit. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. The runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviors are turned off if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`. Before 1.25, the default was the number of logical CPUs (`runtime.NumCPU`).
Sources: doc/go1.25.md:100-121

## go-06
Answer: The register-based calling convention arrived in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24: a type alias can be parameterized like a defined type. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit works together with GOGC and is respected even when `GOGC=off`. Small limits, around tens of MB or less, are less likely to be respected.
Sources: doc/go1.19.md:150-172

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive (new in Go 1.21) suggests a minimum toolchain, which may be newer than the strict minimum set by the `go` line.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:167-176

## go-11
Answer: Yes, from Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The lexical section of the reference lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other parts of the documents also mention a `toolchain` line/directive (Go 1.21) and `tool` directives (Go 1.24).
Sources: ref/mod.md:397-399; doc/toolchain.md:34-38; doc/go1.24.md:33-38

## go-16
Answer: `GOPROXY` is a list of proxies. If a URL is followed by a comma, the go command moves on to the next source only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it moves on after any error, including timeouts. With a list like `https://proxy.corp.example.com,https://proxy.golang.org,direct`, a 404 or 410 from the first proxy sends the go command to `proxy.golang.org`, then to direct connections to the repositories. The default is `https://proxy.golang.org,direct`, which does not fall back to `direct` on errors other than those.
Sources: ref/mod.md:2895-2906; ref/mod.md:3721-3729; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB. The heap target is Live heap + (Live heap + GC roots) × GOGC/100. Here the GC work is 8 + 1 + 1 = 10 MiB, and GOGC 50 gives 50% of that. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init <module-path>`, for example `go mod init example.com/hello`, which prints "go: creating new go.mod: module example.com/hello".
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32; doc/tutorial/database-access.md:81-84

## go-19
Answer: Run `go test` with the `-fuzz` flag, for example `go test -fuzz=Fuzz`. `go test` also accepts `-fuzztime` and `-fuzzminimizetime` (see `go help testflag`), and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/tutorial/fuzz.md:304-310; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Django, Ruby and Rails do not appear in the documents; the closest material is general deployment advice, such as the GC guide's notes on memory limits.
Sources: doc/gc-guide.html:extracted-lines:203-209; doc/faq.md

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear in the documents; the FAQ only notes that Docker and Kubernetes are written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. Blockchain does not appear anywhere, and no document covers training machine learning models.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works and how to set it (the `GOGC` environment variable, `SetGCPercent`, or `off`), and its examples use GOGC=100, but it never says 100 is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents define a module proxy and describe the GOPROXY protocol, but give no count of modules the public proxy serves.
Sources: ref/mod.md:4697-4743; ref/mod.md:2895-2906