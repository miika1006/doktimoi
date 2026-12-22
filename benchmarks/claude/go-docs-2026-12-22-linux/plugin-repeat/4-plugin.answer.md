## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The if-else form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map; for a slice, it zeroes all elements. Go 1.21 also added a matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:46-51; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a "for" loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. The FAQ describes the older workaround: create a new variable each iteration, for example by passing `v` as an argument to the closure.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` manually, through the environment variable or `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: Go 1.17 introduced it. Programs ran about 5% faster, and binaries were typically about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86: `linux/amd64`, `darwin/amd64` and `windows/amd64`.
Sources: doc/go1.17.md:371-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, for example `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:54-57

## go-08
Answer: Go 1.24 fully supports generic type aliases. In Go 1.24 you could turn the feature off with `GOEXPERIMENT=noaliastypeparams`; that setting was due to be removed in Go 1.25. The compiler mistakenly checked for language version 1.23. Starting with Go 1.28, declaring a generic type alias requires language version Go 1.24 or later.
Sources: doc/go1.24.md:20-25; doc/go1.28.md:112-119

## go-09
Answer: Go 1.19 introduced the soft memory limit. The `GOMEMLIMIT` environment variable sets it; you can also use `runtime/debug.SetMemoryLimit`. The limit applies even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` line in `go.mod` (or `go.work`) sets a preferred toolchain, and it takes precedence over the `go` line when choosing which toolchain to use. The `go` line sets the minimum required Go version.
Sources: doc/toolchain.md:20-46; doc/toolchain.md:47-60

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so `go build` uses a `default.pgo` profile it finds in the main package's directory. `-pgo=off` turns PGO off, and `-pgo=/path` points to a specific profile. Before Go 1.21 the default was `-pgo=off`.
Sources: doc/pgo.md:55-71; doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: By default, `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix, such as `-beta`, is unstable, and unstable versions are not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. The same applies to any version with major version 0.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The Go Modules Reference's "Lexical elements" section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The toolchain guide also describes a `toolchain` line in `go.mod`.
Sources: ref/mod.md:397-398; ref/mod.md:339-356; doc/toolchain.md:35-39

## go-16
Answer: If no modules are found, the `go` command tries the next entry in the `GOPROXY` list, and reports an error once no entries are left. If modules are found but none contains the package, it reports an error. In a proxy list, a 404 (Not Found) or 410 (Gone) response falls through to the next proxy; any other error status does not.
Sources: ref/mod.md:303-311; ref/mod.md:4466-4472; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 + 1 + 1). Yes, the root set (stacks and globals) counts: the target is live heap + (live heap + GC roots) × GOGC/100. GOGC has included the root set only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`, which prints `go: creating new go.mod: module example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the default settings work for most cases. `go test` also accepts `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-186; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents don't mention Django or Ruby on Rails, or how to deploy a Go service with them.
Sources: doc/faq.md:371-395; doc/gc-guide.html:extracted-lines:203-209

## go-21
Answer: NOT DOCUMENTED. The index search found no mention of Terraform or Ansible in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents don't cover training machine learning models or running blockchain nodes in Go.
Sources: doc/faq.md:2048-2057; doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC and uses 100 as an example value, and says it can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`, but it doesn't call any value the default.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The documents only say that Go tools download modules by default from proxy.golang.org, a public mirror run by Google, or directly from the repository; they give no module count.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3713-3740