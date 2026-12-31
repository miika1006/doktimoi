## go-01
Answer: No. Go has no ternary (`?:`) operator. Write an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Pass shared values around on channels so that only one goroutine has access to a value at any given time. Effective Go adds that this can be taken too far: a reference count, for example, may be best done with a mutex around an integer variable. As a high-level approach, though, using channels to control access makes clear, correct programs easier to write.
Sources: doc/effective_go.html:extracted-lines:1549-1559; doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before Go 1.22, every iteration used the same instance of the loop variable, so all the closures shared it. The workaround was to pass the variable as an argument or declare `v := v` inside the loop. Go 1.22 creates the loop variables anew for each iteration, which removes the problem. `vet` no longer reports these captures in files that require Go 1.22 or newer, set through go.mod or a per-file build constraint.
Sources: doc/faq.md:1446-1454; doc/faq.md:1472-1522; doc/go1.22.md:133-143

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored.

On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off automatically if you set `GOMAXPROCS` yourself, through the environment variable or `runtime.GOMAXPROCS`. They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Separately, Go 1.19 brought register-based passing to `riscv64`, with typical gains of 10% or more there.
Sources: doc/go1.17.md:371-383; doc/go1.19.md:62-67

## go-07
Answer: Use the prefix `0b` or `0B`, as in `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-57

## go-08
Answer: Since Go 1.24. Go 1.23 offered them only as a preview. In Go 1.24 the feature can still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25; doc/go1.23.md:38-41

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It is respected even when `GOGC=off`.
Sources: doc/go1.19.md:147-166; doc/gc-guide.html:extracted-lines:139-143

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. In standard toolchains this default comes from `$GOROOT/go.env`; repackaged toolchains may change it. If that file is missing or sets nothing, `local` is assumed.

The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line's minimum. It only takes effect when the module is the main module and the default toolchain is older than the one suggested.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:205-214; doc/go1.21.md:167-176; ref/mod.md:627-637

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so `go build` uses a pprof CPU profile named `default.pgo` in the main package's directory if one is there. `-pgo=off` turns PGO off, and `-pgo=/path/to/profile` uses a specific file. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/go1.21.md:180-187; doc/pgo.md:55-71

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. `DB.SetMaxIdleConns` changes this limit.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary with the DBMS and driver. For example, the pq driver for Postgres takes `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees. Versions with a pre-release suffix are unstable and have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:70-79; doc/modules/version-numbers.md:146-149; ref/mod.md:130-133

## go-15
Answer: The lexical-elements section of the reference lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference also documents a separate `toolchain` directive for go.mod.
Sources: ref/mod.md:397-398; ref/mod.md:627-637

## go-16
Answer: If no module is found at a `GOPROXY` entry, the go command tries the next entry in the list, and reports an error when no entries are left. If a module is found but none of the modules contain the package, it reports an error.

With comma separators, it falls back only after a 404 (Not Found) or 410 (Gone) response. With pipe separators, it falls back after any error, including timeouts.
Sources: ref/mod.md:301-312; ref/mod.md:2895-2906

## go-17
Answer: 5 MiB. The work is 8 + 1 + 1 = 10 MiB, and at GOGC 50 the GC allows 50% of that. The formula is Target heap = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set (stacks and globals) counts, but only as of Go 1.18; before that only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-103

## go-18
Answer: `go mod init` with the module path, for example `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz`. By default fuzzing runs until it finds a failing input or you cancel it (e.g. with Ctrl^C). Other options include `-fuzztime` and `-fuzzminimizetime`.
Sources: doc/security/fuzz/index.md:95-102; doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306; doc/go1.18.md:366-381

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails; they only discuss server project layout and containerised deployments in general terms.
Sources: doc/faq.md:1370-1404; doc/modules/layout.md:253-259; doc/gc-guide.html:extracted-lines:189-203

## go-21
Answer: NOT DOCUMENTED. Terraform and Ansible do not appear in the documents; the FAQ only notes that cloud projects such as Docker and Kubernetes are written in Go.
Sources: doc/faq.md:200-215

## go-22
Answer: NOT DOCUMENTED. The documents do not cover machine learning or blockchain nodes; the closest hits were unrelated passages.
Sources: doc/faq.md:2046-2057; doc/go1.25.md:449-457

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, its formula and worked examples using 100, 50 and 200, and how to set it (the `GOGC` variable, `SetGCPercent`, or `GOGC=off`). It never states which value is the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents say the default `GOPROXY` is `https://proxy.golang.org,direct`, a public Google-run module mirror, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:548-572; ref/mod.md:3866-3877; ref/mod.md:3680-3715
