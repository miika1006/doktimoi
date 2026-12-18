## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and the FAQ says a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." Structure the program so that only one goroutine at a time is responsible for a particular piece of data, and use channels to coordinate. The approach can be taken too far: for simple tasks such as reference counts or small-scale mutual exclusion, a mutex or the `sync`/`sync/atomic` primitives may be best. Large concurrent programs often use both.
Sources: doc/faq.md:1287-1312; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it zeroes all elements.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:925-946

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. Because of this, `vet` no longer reports such captures in files that require Go 1.22 or newer (set by go.mod or a build constraint). For older versions, you pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/go1.22.md:133-143; doc/faq.md:1446-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this generally matches the "CPU limit" option; the "CPU requests" option is ignored. On all OSes the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviors are turned off if `GOMAXPROCS` is set manually (environment variable or `runtime.GOMAXPROCS`). They can also be turned off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:100-121

## go-06
Answer: The change came in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit. The go.mod language version must be at least 1.13.
Sources: doc/go1.13.md:34-73

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. For now you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:149-170; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The form `<name>+auto`, such as `go1.21.3+auto`, sets the starting default toolchain. The `toolchain` directive in go.mod (new in Go 1.21) sets a suggested minimum toolchain, which may be newer than the strict `go` minimum. If the `toolchain` line is missing, the module is treated as if it had `toolchain go<V>`, where V is the version from the `go` line.
Sources: doc/toolchain.md:52-58; doc/toolchain.md:134-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, and the go command uses a file named `default.pgo` in the main package's directory if one is there. In Go 1.20, PGO was a preview: it needed `-pgo=auto` and only one main package on the command line. `-pgo=off` turns it off.
Sources: doc/go1.21.md:178-187; doc/go1.21.md:260-268; doc/go1.20.md:151-162

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79, 146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The Modules Reference lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. Other documents also describe a `toolchain` line in go.mod.
Sources: ref/mod.md:383-416; doc/toolchain.md:134-149

## go-16
Answer: For each entry in the `GOPROXY` list, the go command asks for the latest version of each module path that could provide the package (each prefix of the package path). If that proxy finds no modules (404 or 410 responses), the go command tries the next `GOPROXY` entry, and reports an error when no entries are left. If modules are found but none contain the package, it reports an error. When a proxy URL is followed by a comma, the go command falls back only after a 404 or 410, and other errors are terminal. After a pipe, it falls back after any error. The default `GOPROXY` is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:303-335; ref/mod.md:4466-4515; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap plus 1 MiB stacks plus 1 MiB globals), using target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello` (in general, `go mod init <module path>`). It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The test must be a `FuzzXxx` function that takes `*testing.F`, and it must be in a `*_test.go` file. The default go command settings work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/security/fuzz/index.md:39-59

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the closest material is a tutorial on writing a RESTful web service with Go and the Gin Web Framework.
Sources: doc/tutorial/web-service-gin.md:6-7, 573-584; doc/tutorial/index.html:extracted-lines:1-16

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible; the FAQ only says that Docker and Kubernetes are major cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219

## go-22
Answer: NOT DOCUMENTED. No document covers training a machine learning model or running a blockchain node in Go.
Sources: doc/faq.md:983-1007, 2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC with values of 100, 50 and 200 and describes `GOGC=off`, but never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/go1.19.md:149-170

## go-24
Answer: NOT DOCUMENTED. The documents say that proxy.golang.org is the public Google-run module mirror and the default proxy, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30; ref/mod.md:3491-3522