## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, a "for" loop's variables were created once and updated on every iteration. From Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. Because of this, `vet` no longer reports function literals that capture loop variables in files that require Go 1.22 or newer (set by go.mod or a per-file build constraint). In older code, the FAQ's fix is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:26-35; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself (with the environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: This came in Go 1.17. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. Both features came in Go 1.13.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24: a type alias may be parameterized like a defined type. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. It works together with `GOGC` and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The go.mod `toolchain` directive suggests a minimum toolchain, which may be newer than the strict `go` minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; doc/go1.21.md:173-176; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default an `sql.DB` keeps two idle connections at any given moment. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in programs with a lot of parallelism.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, many examples use `?`, but the pq driver for Postgres takes `$1` instead.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release such as `vx.x.x-beta.2` marks a milestone like alpha or beta and carries no stability guarantees. Versions with a pre-release suffix are unstable and not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:73-78; ref/mod.md:130-133

## go-15
Answer: The Lexical elements section of the modules reference lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents the `toolchain`, `godebug` and `ignore` directives.
Sources: ref/mod.md:397-398; ref/mod.md:629-650; ref/mod.md:654-677; ref/mod.md:756-782

## go-16
Answer: It depends on the separator after that proxy's URL in `GOPROXY`:
- **Comma:** the go command tries the next proxy only after an HTTP 404 or 410 response.
- **Pipe (`|`):** it tries the next proxy after any error.

The default is `https://proxy.golang.org,direct`, so after a 404 or 410 the go command falls back to a direct download from the repository. It does not fall back on other errors. If a proxy returns any other error status (for example 403), later entries are not tried.
Sources: doc/go1.15.md:102-111; doc/modules/managing-dependencies.md:560-578; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts: target heap = live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that it counted just the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`. It prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test` with the `-fuzz` flag, for example `go test -fuzz=FuzzReverse`. Plain `go test` (or `go test -run=FuzzReverse`) runs only the seed inputs without fuzzing. Failing inputs that fuzzing finds are added to the seed corpus and used on later plain `go test` runs. (The exact `-fuzz=` command is my inference: the passages I read only mention the flag by name.)
Sources: doc/tutorial/fuzz.md:293-302; doc/tutorial/fuzz.md:355-368

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the deployment mentions found are unrelated (for example, gc-guide advice on memory limits).
Sources: none (searched the whole index; no matches for django, ruby or rails)

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or infrastructure provisioning.
Sources: none (searched the whole index; no matches)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes; "blockchain" appears nowhere.
Sources: none (searched the whole index; only unrelated hits)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and the heap-target formula and uses 100 in its examples (alongside 50 and 200), but I found no statement of its default value.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:121-127; doc/go1.19.md:154-166

## go-24
Answer: NOT DOCUMENTED. The documents only say that proxy.golang.org is a public Google-run module mirror and the default first entry in `GOPROXY`; they give no number of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3868-3877