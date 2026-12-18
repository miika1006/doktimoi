## go-01
Answer: No. Go has no ternary operator (`?:`). Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because the designers had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." You can structure a program so that only one goroutine at a time is responsible for a given piece of data, using goroutines and channels. The low-level `sync` and `sync/atomic` packages are fine for simple jobs like reference counts or small-scale mutual exclusion. Large concurrent programs often use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Loop variables are now created anew for each iteration, so a closure no longer risks using a variable after the loop has updated it. This applies to files that require Go 1.22 or newer, set by go.mod or a per-file build constraint, and `vet` no longer reports these captures there. In older code, the documented fix is to make a new variable each iteration, for example by passing `v` as an argument to the closure.
Sources: doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: From Go 1.25, on Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit usually matches the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17's register-based calling convention made programs about 5% faster on benchmarks, and binaries typically about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (added in Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. For now you can turn it off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even with `GOGC=off`. Very small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto`, for example `go1.21.3+auto`, sets the starting toolchain. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. If there is no `toolchain` line, `go 1.21.0` is read as if it said `toolchain go1.21.0`.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:145-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. `-pgo=off` turns it off. In Go 1.20, `auto` worked only when a single main package was given on the command line; Go 1.21 removed that restriction.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two by default. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:10-26

## go-14
Answer: No. A pre-release version such as `v1.5.0-beta` is unstable and has no compatibility requirements. It may not be compatible with `v1.5.0`, and it sorts before the matching release version.
Sources: ref/mod.md:130-133; ref/mod.md:4772-4778

## go-15
Answer: The lexical-elements section lists `module`, `go`, `require`, `replace`, `exclude` and `retract`. The EBNF grammar in the same document also includes `tool` and `ignore` directives (ToolDirective, IgnoreDirective), so the two sections disagree. Separately, the toolchain documentation describes a `toolchain` line in go.mod.
Sources: ref/mod.md:397-398; ref/mod.md:471-485; doc/toolchain.md:145-146

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package (each prefix of the package path). If no modules are found, it tries the next entry in the list, and reports an error if none are left. If modules are found but none contain the package, it reports an error. With comma separators, it moves to the next proxy only after a 404 or 410 response. With a pipe (`|`), it moves on after any error.
Sources: ref/mod.md:303-328; doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:577-578

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts: target = live heap + (live heap + GC roots) × GOGC/100. This has been true only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. The defaults suit most cases. Other options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/security/fuzz/index.md:104-117; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Rails appears anywhere in the documentation.
Sources: none

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documentation.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" doesn't appear in the documentation, and nothing covers training machine learning models.
Sources: doc/faq.md:2048-2057

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and gives examples with values of 100, 50 and 200, but never says which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say tools download from proxy.golang.org (a public mirror run by Google) by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516