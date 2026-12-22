## go-01
Answer: No. Go has no ternary testing operation (`?:`). Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." In other words, pass data between goroutines through communication (channels) rather than letting them share memory directly.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. From Go 1.22 on, loop variables are created anew for each iteration, so a closure no longer sees the variable after the loop updates it. Before Go 1.22, closures shared the loop variable. In files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports these references.
Sources: doc/faq.md:1444-1454; doc/go1.22.md:133-143

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes.

Both behaviours are turned off if you set `GOMAXPROCS` manually, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced the register-based calling convention. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64` and `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B` writes a binary integer literal, for example `0b1011`. This was added in Go 1.13. Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which fully supports generic (parameterized) type aliases. In Go 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. The `GOMEMLIMIT` environment variable sets it; `runtime/debug.SetMemoryLimit` does the same in code. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which enables automatic toolchain switching. The `toolchain` line in `go.mod` (or `go.work`) sets a preferred toolchain, and it takes precedence over the `go` line when the go command chooses a toolchain. The `go` line itself sets the minimum Go version required to use the module.
Sources: doc/toolchain.md:6-60

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the go command uses a file named `default.pgo` if one is in the main package's directory. Before Go 1.21 the default was `-pgo=off`. You can pass `-pgo=off` to disable PGO, or `-pgo=/path/to/profile` to use another file.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:55-71

## go-12
Answer: By default an `sql.DB` keeps two idle connections. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the database system and driver. For example, the `pq` driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62; doc/database/sql-injection.md:23-28

## go-14
Answer: No. A version with a pre-release suffix (such as `v1.5.0-beta`) is unstable and has no compatibility requirements, so `v1.5.0-beta` may not be compatible with `v1.5.0`. Only stable releases guarantee backward compatibility.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:35-83

## go-15
Answer: The go.mod grammar allows these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The `toolchain` line is also used in go.mod, but it does not appear in this grammar list.
Sources: ref/mod.md:469-495; doc/toolchain.md:13-14

## go-16
Answer: It depends on the separator after that proxy's URL in the `GOPROXY` list. After a comma, the go command moves on to the next source only if the proxy answers 404 (Not Found) or 410 (Gone). After a pipe (`|`), it moves on after any error, including timeouts. It tries the proxies in order until it gets a successful response or a terminal error. For example, an error such as 403 after a comma stops the fallback.
Sources: ref/mod.md:2895-2906; ref/mod.md:4467-4473; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB. Yes, the root set counts: the 10 MiB of work is 8 MiB of live heap plus 2 MiB of roots, and GOGC 50 allows 50% of that. The formula is target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init example/hello`. The tutorial says to run `go mod init` with the module path, and the command prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial does this with `go test -fuzz=Fuzz`. The default settings work for most cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-319

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails at all.
Sources: doc/faq.md:1370-1404; doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible; "infrastructure" appears only in unrelated contexts.
Sources: doc/faq.md:202-219; doc/faq.md:1961-1969

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine-learning models or running a blockchain node.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with example values of 50, 100 and 200 and says it can be set through the `GOGC` environment variable, `SetGCPercent`, or `GOGC=off`, but it does not state a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the tools download modules from proxy.golang.org (a public Google-run module mirror) by default, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-575; ref/mod.md:4736-4739