## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because it was often used to write expressions that are hard to read. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory. Instead, share memory by communicating." For higher-level coordination, use goroutines and channels and structure the program so that only one goroutine at a time is responsible for a given piece of data. The `sync` and `sync/atomic` packages suit simple tasks such as incrementing reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The new `reflect.Value.Clear` method does the same thing.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:925-939

## go-04
Answer: Not since Go 1.22. Before 1.22, the variables declared by a `for` loop were created once and updated on each iteration, so closures shared them. Since Go 1.22, each iteration creates new variables, which avoids accidental sharing. `vet` no longer reports such captures in files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint. For older versions, the FAQ suggests passing the variable to the closure as an argument.
Sources: doc/go1.22.md:24-31; doc/go1.22.md:133-143; doc/faq.md:1476-1494

## go-05
Answer: This applies from Go 1.25. On Linux, the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. In Kubernetes the cgroup limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. Both behaviors are turned off if `GOMAXPROCS` is set manually, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19. Set the limit with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit applies even when `GOGC=off`. Very small limits, around tens of MB or less, are less likely to be respected.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The `<name>+auto` form, such as `go1.21.3+auto`, sets the starting toolchain. The `toolchain` directive in go.mod (added in Go 1.21) sets a suggested minimum toolchain, which may be newer than the `go` line. If there is no `toolchain` line, the docs treat it as `toolchain goV`, where V is the version on the `go` line.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:134-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so if a file named `default.pgo` is in the main package's directory, the `go` command uses it. `-pgo=off` turns PGO off. In Go 1.20 PGO was a preview, `-pgo=auto` had to be set explicitly, and only a single main package was allowed.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-163

## go-12
Answer: Two by default. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs, and `DB.SetConnMaxIdleTime` can then close the extra idle connections later.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:58-67

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the `pq` driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and has no stability guarantees. Versions with a pre-release suffix are unstable and need not be compatible; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`. By default the `go` command prefers release versions, so users must request a pre-release explicitly, as in `go get example.com/theirmodule@v1.2.3-alpha`.
Sources: doc/modules/version-numbers.md:70-79, 146-149; ref/mod.md:130-133; doc/modules/release-workflow.md:99-122

## go-15
Answer: The go.mod grammar lists these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The toolchain documentation also describes a `toolchain` line in go.mod, although this grammar does not list it. The `exclude` and `replace` directives apply only in the main module and are ignored in modules that depend on it.
Sources: ref/mod.md:471-495; doc/toolchain.md:134-146; doc/modules/gomod-ref.md:560-567

## go-16
Answer: By default, `GOPROXY="https://proxy.golang.org,direct"`: the `go` command tries the Google-run module mirror first, then downloads directly from the module's repository if the mirror does not have the module. The separator controls fallback:
- After a comma, the `go` command moves to the next source only on a 404 (Not Found) or 410 (Gone) response.
- After a pipe (`|`), it moves on after any error, including timeouts.
Sources: ref/mod.md:2888-2906; doc/modules/managing-dependencies.md:550-578; ref/mod.md:4503-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (8 + 1 + 1). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18. Before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example.com/greetings`, which prints `go: creating new go.mod: module example.com/greetings`. In the next tutorial step, the caller module is created with `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz FuzzFoo` or `go test -fuzz=Fuzz`. Useful options:
- `-fuzztime` sets the total time or number of iterations; by default fuzzing runs indefinitely. Example: `go test -fuzz=Fuzz -fuzztime 30s`.
- `-fuzzminimizetime` limits each minimization attempt; the default is 60 seconds, and `0` turns minimization off.
- `-parallel` sets how many fuzzing processes run at once; the default is `$GOMAXPROCS`.

These flags exist since Go 1.18.
Sources: doc/security/fuzz/index.md:181-199; doc/security/fuzz/index.md:104-114; doc/tutorial/fuzz.md:304-306, 695-696; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine-learning model training or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses GOGC=100 as an example, and says it can be set with the `GOGC` environment variable or `SetGCPercent` (`GOGC=off` turns the collector off). It never states a default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Google-run public module mirror but give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3491-3522