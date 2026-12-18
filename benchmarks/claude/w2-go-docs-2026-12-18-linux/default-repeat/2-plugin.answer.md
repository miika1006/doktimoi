## go-01
Answer: No. Go has no ternary operator (`?:`). Use an if/else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if/else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For higher-level coordination, use goroutines and channels, for example by making only one goroutine at a time responsible for a given piece of data. The sync and sync/atomic packages suit simple tasks such as incrementing reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38-55; doc/go1.21.md:925-946

## go-04
Answer: No, not since Go 1.22. Each iteration of a "for" loop now creates new variables, which avoids accidental sharing. Before 1.22 the variables were created once and updated on each iteration. The new rule applies to files that require Go 1.22 or newer, through their go.mod or a per-file build constraint. For those files, `vet` no longer reports closures that capture loop variables. Under the old semantics, the fix was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. On all OSes the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. In Kubernetes the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Both behaviors turn off if you set GOMAXPROCS yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and binaries about 2% smaller. The convention was enabled for Linux, macOS and Windows on 64-bit x86: the `linux/amd64`, `darwin/amd64` and `windows/amd64` ports.
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. This came in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even when `GOGC=off`. Small limits of tens of MB or less are less likely to be respected.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The form `<name>+auto` sets a starting default, for example `go1.21.3+auto`. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. If there is no `toolchain` line, it is treated as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:134-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview, and `-pgo=auto` had to be requested explicitly and required a single main package.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising the limit can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the database and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The lexical-elements section lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The go.mod grammar also includes `tool` and `ignore` directives, and Go 1.25 added `ignore`. The toolchain docs describe a `toolchain` line as well.
Sources: ref/mod.md:397-398; ref/mod.md:471-495; doc/go1.25.md:43-47; doc/toolchain.md:134-149

## go-16
Answer: A proxy signals that it doesn't have a module by returning 404 (Not Found) or 410 (Gone). In `GOPROXY`, if the proxy URL is followed by a comma, the go command moves to the next URL only after a 404 or 410, and treats any other error as terminal. If the URL is followed by a pipe (`|`), it moves to the next source after any error, including timeouts. With the default `https://proxy.golang.org,direct`, it falls back to a direct connection when the mirror doesn't have the module.
Sources: ref/mod.md:4470-4481; ref/mod.md:4503-4505; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`. You run it from the new `hello` directory.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo`. The default settings work for most cases. Go 1.18 added the related options `-fuzztime` and `-fuzzminimizetime`, plus `go clean -fuzzcache`.
Sources: doc/security/fuzz/index.md:104-114; doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The search found no mention of Django or Ruby on Rails in the documents.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The search found no mention of Terraform or Ansible in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The search found nothing on machine-learning training or blockchain nodes in the documents.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with examples at values 50, 100 and 200, and mentions a GOGC of 100 in a container scenario, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-157

## go-24
Answer: NOT DOCUMENTED. The documents describe module proxies and the default `proxy.golang.org` mirror but give no count of modules served.
Sources: ref/mod.md:4470-4505; doc/go1.15.md:102-111