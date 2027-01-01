I answered 20 of the 24 questions from the corpus. Four are marked NOT DOCUMENTED: go-21, go-22, go-23 and go-24. go-20 is answered, but the answer is that the docs have no Django or Rails guidance.

## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers had seen `?:` used too often to build very hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1522-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Use goroutines and channels, and structure the program so that only one goroutine at a time is responsible for a given piece of data. For simple tasks like reference counts or small-scale mutual exclusion, the low-level `sync` and `sync/atomic` packages are fine. Large programs are likely to use both approaches.
Sources: doc/faq.md:1290-1312; doc/effective_go.html:2724-2727

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map, and zeroes all elements of a slice.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, not since Go 1.22. Before 1.22, a for loop's variables were created once and updated on each iteration, so closures (for example, goroutines) shared one variable and might print `c, c, c`. The workarounds were to pass the value as an argument or to write `v := v`. In Go 1.22 each iteration creates new variables, which removes this bug. Go 1.21 offered this change as a preview.
Sources: doc/faq.md:1444-1518; doc/go1.22.md:28-32; doc/go1.21.md:115-118

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this usually corresponds to the "CPU limit" option; the "CPU requests" option is ignored. On all operating systems the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: About 5% faster, with binaries typically about 2% smaller (Go 1.17). It was enabled on Linux, macOS and Windows on 64-bit x86: the `linux/amd64`, `darwin/amd64` and `windows/amd64` ports.
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, a setting due to be removed in Go 1.25. Go 1.23 had only preview support, behind `GOEXPERIMENT=aliastypeparams` and not across package boundaries.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 added the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with `GOGC` and is respected even when `GOGC=off`. Very small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-169

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod (new in Go 1.21) sets a suggested minimum toolchain, which may be newer than the strict `go` minimum.
Sources: doc/toolchain.md:52-56; doc/go1.21.md:174-176

## go-11
Answer: Yes. Since Go 1.21 the `-pgo` flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off.
Sources: doc/pgo.md:55-63; doc/go1.21.md:180-186

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any moment. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals a milestone like an alpha or beta and carries no stability guarantees. Versions with a pre-release suffix (or major version 0) are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:74-78; ref/mod.md:130-133

## go-15
Answer: According to the go.mod lexical rules, the allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-398

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`:
- **Comma:** if the proxy answers 404 (Not Found) or 410 (Gone), the go command moves on to the next URL. Any other error is terminal.
- **Pipe (`|`):** it moves on after any error, including timeouts.

The default is `https://proxy.golang.org,direct`: the public proxy first, then a direct download from the repository.
Sources: ref/mod.md:4467-4482; doc/modules/managing-dependencies.md:560-568

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work, using Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, only the live heap counted.
Sources: doc/gc-guide.html:433-455

## go-18
Answer: `go mod init`, given the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. Plain `go test` runs only the seed inputs, without fuzzing. Useful flags:
- `-fuzztime`: total time or iterations; runs indefinitely by default.
- `-fuzzminimizetime`: default 60s; `0` turns minimization off.
- `-parallel`: default `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:181-199; doc/tutorial/fuzz.md:293-317

## go-20
Answer: The documents don't cover Django or Ruby on Rails. The closest material is a tutorial on building a RESTful web service with the Gin framework, and server-project layout guidance that explicitly leaves deployment out.
Sources: doc/tutorial/web-service-gin.md:7-8; doc/modules/layout.md:256-259

## go-21
Answer: NOT DOCUMENTED. Searches found no mention of Terraform, Ansible or infrastructure provisioning.
Sources: doc/modules/layout.md; doc/articles/go_command.html

## go-22
Answer: NOT DOCUMENTED. Searches found no material on training machine learning models or running blockchain nodes; the tutorials cover modules, databases, web services, generics and fuzzing.
Sources: doc/tutorial/database-access.md; doc/tutorial/create-module.html; doc/modules/layout.md

## go-23
Answer: NOT DOCUMENTED. The GC guide explains what GOGC does, how to set it (`GOGC` variable or `SetGCPercent`) and that `GOGC=off` turns the GC off. It uses GOGC values of 100, 50 and 200 as examples but never states the default.
Sources: doc/gc-guide.html:416-493; doc/go1.19.md:159-162

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules through the Google-run mirror proxy.golang.org by default, but give no count of the modules it serves.
Sources: doc/go1.13.md:23-26; ref/mod.md:3510-3513; doc/modules/managing-dependencies.md:560-568