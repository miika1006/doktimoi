## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1549-1561; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it zeroes all elements. The same release added the `reflect` method `Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38, 46-50; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. Before Go 1.22, the FAQ's fix was to pass the variable to the closure as an argument, e.g. `go func(u string){...}(v)`. The transition tooling still works as it did in Go 1.21.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. On all OSes, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes. In Kubernetes, the cgroup limit generally corresponds to the "CPU limit" option. The "CPU requests" option is not considered. Both behaviors turn off if `GOMAXPROCS` is set manually (through the environment variable or `runtime.GOMAXPROCS`). They can also be turned off explicitly with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:94-121

## go-06
Answer: The change came in Go 1.17. Benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-381

## go-07
Answer: The prefix `0b` or `0B` writes a binary integer literal, e.g. `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped: the digits of any number literal can be separated with underscores, as in `1_000_000` or `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In Go 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It works together with GOGC and is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which enables toolchain switching. The alternate form `<name>+auto`, e.g. `go1.21.3+auto`, sets the default toolchain the go command starts from. The `toolchain` directive in go.mod suggests a toolchain, whose version cannot be lower than the `go` directive's version. It only has an effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview, `auto` had to be requested explicitly, and it was limited to a single main package.
Sources: doc/go1.21.md:180-187, 260-268; doc/go1.20.md:151-163

## go-12
Answer: By default, an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`. By default, an idle connection stays in the pool until it is needed again; `DB.SetConnMaxIdleTime` can release idle connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Parameter placeholders depend on the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-26; doc/database/prepared-statements.md:5-12

## go-14
Answer: No. A version with a pre-release suffix, such as `v1.5.0-beta`, is unstable and is not subject to compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-76

## go-15
Answer: The documents disagree on this. The lexical-elements section lists the allowed keywords as `module`, `go`, `require`, `replace`, `exclude` and `retract`. The EBNF grammar's `Directive` rule also includes `tool` and `ignore` directives (`ignore` was added in Go 1.25). The same reference documents `toolchain` and `godebug` directives as well.
Sources: ref/mod.md:337-420 (lexical keywords around lines 396-397); ref/mod.md:471-495; ref/mod.md:629-660; doc/go1.25.md:43-47

## go-16
Answer: For each entry in `GOPROXY`, the go command asks for the latest version of every module path that could provide the package (each prefix of the package path). If no modules are found, it tries the next entry in the `GOPROXY` list. A proxy shows a module is unavailable by responding 404 or 410. If modules are found but none contains the package, an error is reported. If no entries are left, an error is reported.
Sources: ref/mod.md:303-328; ref/mod.md:4470-4473

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of GC work (8 + 1 + 1). Yes, the root set counts: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. This applies only as of Go 1.18; before that, GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: Run `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello". The argument is the module path.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: From the module directory, run `go test -fuzz=Fuzz`. It runs until it finds a failing input or you stop it with Ctrl-C. To limit the time, add `-fuzztime`, e.g. `go test -fuzz=Fuzz -fuzztime 30s`. Plain `go test` (or `go test -run=FuzzReverse`) runs only the seed inputs, without fuzzing. Fuzz tests must be in `*_test.go` files.
Sources: doc/tutorial/fuzz.md:293-310, 668-699; doc/security/fuzz/index.md:43

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails; the closest deployment-related text is the GC guide's advice on using memory limits in execution environments.
Sources: doc/gc-guide.html:extracted-lines:203-209; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. A search for Terraform, Ansible and provisioning found nothing in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide never states a default GOGC value. It only shows examples with GOGC values of 50, 100 and 200, and says GOGC can be set through the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`.
Sources: doc/gc-guide.html:extracted-lines:93-119; doc/gc-guide.html:extracted-lines:129-157

## go-24
Answer: NOT DOCUMENTED. The documents say the go command downloads public modules from proxy.golang.org (a Google-run module mirror) by default, but give no count of the modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30