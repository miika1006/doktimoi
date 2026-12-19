The searches are done; here are the answers.

## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says the language's designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Each iteration of a "for" loop now creates new variables, to avoid accidental sharing bugs; before that, the variables were created once and updated on every iteration. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports loop-variable references inside function literals. With the old semantics, the FAQ's workaround is to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:25-32; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower value. Earlier versions defaulted to `runtime.NumCPU`. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes.
Sources: doc/go1.25.md:100-112

## go-06
Answer: The register-based calling convention arrived in Go 1.17. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: The prefix is `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, a type alias can be parameterized like a defined type. For now it can be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and it applies even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The form `<name>+auto` sets which toolchain to start from. The `toolchain` directive in go.mod declares a suggested toolchain, and its version cannot be lower than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line sets the strict minimum Go version.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650; doc/go1.21.md:167-176; doc/modules/gomod-ref.md:221-227

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program with PGO. In Go 1.20 PGO was only a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two by default. You can change the limit with `DB.SetMaxIdleConns`. Idle connections stay in the pool until needed unless you also set `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A version with a pre-release suffix (such as `-beta`) is unstable, as is any version with major version 0. Unstable versions have no compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-75

## go-15
Answer: The lexical section of the Go Modules Reference lists these allowed keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The go.mod reference also documents the `toolchain`, `godebug` and `ignore` directives. I did not check whether it documents a `tool` directive.
Sources: ref/mod.md:381-416; ref/mod.md:339-356; ref/mod.md:629-650; doc/modules/gomod-ref.md:221-227, 255-256, 673-677

## go-16
Answer: For each `GOPROXY` entry, the go command asks for the latest version of every module path that could provide the package (each prefix of the package path). If that proxy finds no modules, the go command moves on to the next `GOPROXY` entry, and reports an error if none are left. If modules are found but none contains the package, that is an error. Fallback also depends on the separator. After a comma, the next entry is tried only after a 404 or 410 response. After a pipe, it is tried after any error. The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:303-335; ref/mod.md:2895-2906; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 live heap + 1 stacks + 1 globals). Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, followed by the module path (for example `go mod init example/mymodule`). This turns on dependency tracking and creates go.mod. I did not open the getting-started tutorial page itself; this answer comes from other tutorials and the go.mod reference.
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32; doc/tutorial/generics.md:61; doc/modules/gomod-ref.md:5-46

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The default go command settings should work for most uses. Without `-fuzz`, fuzz tests run like unit tests: each seed corpus entry is tested against the fuzz target.
Sources: doc/security/fuzz/index.md:181-186; doc/security/fuzz/index.md:77-79

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains that GOGC is set with the `GOGC` environment variable or `SetGCPercent`, gives examples at 50, 100 and 200, and says `GOGC=off` turns the GC off, but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-127

## go-24
Answer: NOT DOCUMENTED. The documents say `proxy.golang.org` is a public Google-run module proxy and the default first `GOPROXY` entry, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:3713-3740