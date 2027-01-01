I answered 20 of the 24 questions from the docs. Four are not documented: go-20, go-21, go-22 and go-24. go-23 also has no explicit answer: the GC guide never says what GOGC's default value is.

## go-01
Answer: No. Go has no `?:` operator. Use an if/else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left it out because they had seen it used too often to build impenetrably complex expressions.
Sources: doc/faq.md:1522-1537

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels, so that only one goroutine is responsible for, or has access to, a piece of data at a time. The docs attach two caveats: this can be taken too far (a reference count may be best done with a mutex around an integer), and the sync and sync/atomic packages are fine for simple, small-scale tasks.
Sources: doc/effective_go.html:2716-2731; doc/faq.md:1290-1309

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; on a slice it zeroes all the elements.
Sources: doc/go1.21.md:38-50

## go-04
Answer: No, not since Go 1.22. Before 1.22, a `for` loop's variables were created once and updated on each iteration, so all closures shared one variable (for example, printing `c, c, c`). The workarounds were to pass the value as an argument or write `v := v`. From Go 1.22, each iteration creates new variables, which removes the problem.
Sources: doc/go1.22.md:28-32; doc/faq.md:1444-1518

## go-05
Answer: From Go 1.25 on Linux, the runtime reads the CPU bandwidth limit of the cgroup the process is in. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this generally matches the "CPU limit" option; the "CPU requests" option is ignored. The runtime also updates GOMAXPROCS periodically when the CPU count or the limit changes. Both behaviours are turned off if you set GOMAXPROCS yourself (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:96-121

## go-06
Answer: Go 1.17 measured about a 5% performance improvement, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:374-381

## go-07
Answer: The prefix is `0b` or `0B`, as in `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 only had preview support (`GOEXPERIMENT=aliastypeparams`, and not across package boundaries). In 1.24 the feature could still be disabled with `GOEXPERIMENT=noaliastypeparams`, a setting slated for removal in 1.25. The Go 1.28 draft notes add that declaring a generic alias now requires language version go 1.24 or later in go.mod.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:39-42; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced it, and the `GOMEMLIMIT` environment variable sets it. You can also use `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`.
Sources: doc/go1.19.md:151-164; doc/gc-guide.html:643-646

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is set in `$GOROOT/go.env` in standard toolchains and is shorthand for `local+auto`. Repackaged toolchains may change it. If go.env is missing or sets nothing, the go command assumes `local`. The `toolchain` directive (added in Go 1.21) sets a suggested minimum toolchain, which may be newer than the strict `go` minimum.
Sources: doc/toolchain.md:52-55; doc/toolchain.md:205-222; doc/go1.21.md:171-176

## go-11
Answer: Yes. Since Go 1.21, `-pgo` defaults to `-pgo=auto`. `go build` then looks for a file named `default.pgo` in the main package's directory and, if it is there, uses it to enable PGO. The `-pgo` flag controls profile selection for more complex cases.
Sources: doc/pgo.md:53-61; doc/go1.21.md:180-186

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`; raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary with the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees. Versions with a pre-release suffix are treated as unstable and are not subject to compatibility requirements: `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-79; ref/mod.md:130-133

## go-15
Answer: The module reference's list of lexical keywords names `module`, `go`, `require`, `replace`, `exclude` and `retract`. The grammar in the same document also includes `tool` and `ignore` directives. Elsewhere, the docs add the `toolchain` directive (Go 1.21) and the `godebug` directive (Go 1.23).
Sources: ref/mod.md:397-398; ref/mod.md:475-485; doc/go1.21.md:174-175; doc/go1.23.md:94-95

## go-16
Answer: It depends on the separator after that proxy in `GOPROXY`:
- **Comma:** the go command moves to the next source only after a 404 (Not Found) or 410 (Gone) response.
- **Pipe:** it moves on after any error, including timeouts.

The list may include `direct` or `off`, and the default is `https://proxy.golang.org,direct`. With a comma, any other status or an unreachable proxy ends the search (Go 1.13 notes).
Sources: ref/mod.md:2890-2906; doc/go1.13.md:157-159; doc/go1.15.md:107-110

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work, using Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:430-455

## go-18
Answer: `go mod init` with the module path; the tutorial runs `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:103-126

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Optional flags:
- `-fuzztime`: how long or how many iterations to run; the default is indefinitely.
- `-fuzzminimizetime`: the default is 60s; `0` disables minimization.
- `-parallel`: the default is `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:179-199

## go-20
Answer: NOT DOCUMENTED. The docs never mention Django or Ruby on Rails; the closest material is the Gin RESTful API tutorial and a note on laying out server projects.
Sources: doc/tutorial/web-service-gin.md; doc/modules/layout.md:255

## go-21
Answer: NOT DOCUMENTED. Nothing in the docs mentions Terraform or Ansible, and there is no guidance on provisioning infrastructure.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The docs have no material on machine-learning training or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains the GOGC formula with worked examples at 100, 50 and 200. It says GOGC can be set through the environment variable or `SetGCPercent`, and `off` disables the GC. It never says what the default value is.
Sources: doc/gc-guide.html:416-493

## go-24
Answer: NOT DOCUMENTED. The docs say only that the go command uses the Go module mirror (proxy.golang.org) for public modules by default, and never give a module count.
Sources: ref/mod.md:3510-3513; doc/go1.13.md:24-26