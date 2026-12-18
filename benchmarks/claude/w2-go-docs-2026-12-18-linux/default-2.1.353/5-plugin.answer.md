## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." For example, structure the program so that only one goroutine at a time is responsible for a particular piece of data, and use goroutines and channels for higher-level coordination. The low-level primitives in `sync` and `sync/atomic` are fine for simple tasks such as reference counts or small-scale mutual exclusion. Large concurrent programs are likely to use both approaches.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-55; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Before 1.22, variables declared by a "for" loop were created once and updated on each iteration, so closures shared them. Since Go 1.22, each iteration creates new variables, which avoids accidental sharing. The new behaviour applies to files that require Go 1.22 or newer, through go.mod or a per-file build constraint. For such files, `vet` no longer reports loop-variable capture. Under the old semantics, the fix was to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`.
Sources: doc/go1.22.md:26-32; doc/go1.22.md:133-143; doc/faq.md:1481-1494

## go-05
Answer: Starting with Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the limit. In Kubernetes this generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours are turned off when `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`. They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix is `0b` or `0B`, e.g. `0b1011` (Go 1.13). Yes, digits can be grouped with underscores, e.g. `0b_1010_0110` or `1_000_000`. An underscore may go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24, which lets a type alias be parameterized like a defined type. In 1.24 you can turn it off with `GOEXPERIMENT=noaliastypeparams`, but that setting is to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages, and it is respected even with `GOGC=off`. Small limits, on the order of tens of MB or less, are less likely to be respected.
Sources: doc/go1.19.md:149-170

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The form `<name>+auto`, e.g. `go1.21.3+auto`, sets the starting default. The go.mod `toolchain` directive suggests a minimum toolchain, which may be newer than the strict `go` minimum. If the `toolchain` line is omitted, it is implicitly `toolchain goV`, where V is the version from the `go` line.
Sources: doc/toolchain.md:40-64; doc/toolchain.md:127-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. In Go 1.20, PGO was a preview, and `-pgo=auto` had to be requested explicitly and required a single main package. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-189; doc/go1.21.md:260-268; doc/go1.20.md:141-169

## go-12
Answer: By default an `sql.DB` keeps two idle connections. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals an alpha or beta milestone and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:70-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: According to the "Lexical elements" section of the modules reference, the allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. The toolchain documentation also describes a `toolchain` line in go.mod.
Sources: ref/mod.md:397-398; ref/mod.md:339-353; doc/toolchain.md:127-146

## go-16
Answer: It depends on how the `GOPROXY` list is separated and what the proxy returns:
- **Comma-separated list:** the go command tries the next proxy only if the current one returns HTTP 404 (Not Found) or 410 (Gone). With the default `https://proxy.golang.org,direct`, it ends by downloading directly from the repository.
- **Other error statuses:** for any other error, such as 403, the go command does not fall back to later entries.
- **Pipe-separated list:** the docs say URLs can be separated with a pipe, but the excerpts I read don't describe how the pipe behaves.
Sources: doc/modules/managing-dependencies.md:560-582; ref/mod.md:3713-3740; ref/mod.md:4470-4472

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap plus 1 MiB stacks plus 1 MiB globals). Yes, the root set counts: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, giving it the module path. The tutorial uses `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`. Fuzzing runs until it finds a failing input, or forever if none occurs; stop it with Ctrl-C, or limit it with `-fuzztime`, e.g. `-fuzztime 10s`. A failing input is saved under `testdata/fuzz/<FuzzName>/`, and plain `go test` reruns it. To rerun one entry, use `go test -run=FuzzReverse/<hash>`. Plain `go test` without `-fuzz` runs only the seed corpus.
Sources: doc/tutorial/fuzz.md:293-368; doc/tutorial/fuzz.md:556-560; doc/tutorial/fuzz.md:676-679

## go-20
Answer: NOT DOCUMENTED. None of the indexed documents mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. None of the indexed documents mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover machine-learning training or running blockchain nodes, and the word "blockchain" doesn't appear in them.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains how GOGC works, how to set it with the `GOGC` variable or `SetGCPercent`, and that `GOGC=off` turns the GC off. Its examples use GOGC 100, but the passages I read never state the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-568; ref/mod.md:3507-3516