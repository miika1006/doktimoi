## go-01
Answer: No. Go has no ternary `?:` operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The FAQ says `?:` was left out because it was often used to build expressions that are hard to read. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In practice, pass data between goroutines over channels rather than having them share memory directly.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements. On a slice it does not remove anything; it sets every element to its zero value. Go 1.21 also added `min` and `max`.
Sources: doc/go1.21.md:38-52

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. The usual workaround was to pass the variable to the closure as an argument. From Go 1.22, each iteration creates new variables, which avoids accidental sharing. This applies to files that require Go 1.22 or newer, set by go.mod or a per-file build constraint. In those files `vet` no longer reports such loop-variable captures.
Sources: doc/go1.22.md:26-34; doc/go1.22.md:133-143; doc/faq.md:1481-1494; doc/faq.md:1515-1518

## go-05
Answer: From Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the cgroup that contains the process. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all OSes the runtime also updates GOMAXPROCS periodically if the CPU count or the cgroup limit changes. Before 1.25, the default was the number of logical CPUs at startup.
Sources: doc/go1.25.md:100-112

## go-06
Answer: Benchmarks showed about 5% better performance and binaries about 2% smaller. This was in Go 1.17. It was enabled on Linux, macOS and Windows for 64-bit x86 only (linux/amd64, darwin/amd64 and windows/amd64).
Sources: doc/go1.17.md:373-381

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Since Go 1.13 you can group digits with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24. A type alias may now be parameterized like a defined type. For now, `GOEXPERIMENT=noaliastypeparams` turns the feature off, but that setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable, or with `runtime/debug.SetMemoryLimit`. The limit applies even when `GOGC=off`.
Sources: doc/go1.19.md:150-162; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod sets a suggested minimum toolchain, which may be newer than the `go` line. It cannot be lower than the `go` version. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. Go 1.20 had PGO only as a preview.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections at any given moment. You can change this with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. Many examples use `?`, but the pq driver for Postgres uses a form like `$1`.
Sources: doc/database/sql-injection.md:23-25; doc/database/querying.md:59-62

## go-14
Answer: No. A version with a pre-release suffix such as `-beta` is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-75

## go-15
Answer: The lexical section lists these keywords: `module`, `go`, `require`, `replace`, `exclude` and `retract`. The same reference's grammar also includes `tool` and `ignore` directives. The `toolchain` directive is documented in its own section.
Sources: ref/mod.md:397-401; ref/mod.md:469-485; ref/mod.md:629-650

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order. If a proxy answers 404 (Not Found) or 410 (Gone), it moves to the next entry. With the default `https://proxy.golang.org,direct`, that means connecting directly to the version control system. Any other error status is treated as terminal, and the command does not fall back to later entries.
Sources: ref/mod.md:4466-4472; ref/mod.md:3713-3740; ref/mod.md:3868-3889

## go-17
Answer: 5 MiB. Since Go 1.18 the root set counts, so the work is 8 + 1 + 1 = 10 MiB, and 50% of that is 5 MiB. The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Before Go 1.18 only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example/hello`. It prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, where the `-fuzz` value is a regex that matches a single fuzz test. Without `-fuzz`, `go test` only runs the seed corpus like a unit test. By default the package's other tests run before fuzzing starts, and fuzzing can run indefinitely unless you stop it. Fuzzing should run on a platform with coverage instrumentation (currently AMD64 and ARM64).
Sources: doc/security/fuzz/index.md:74-93; doc/security/fuzz/index.md:184-189

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and they give no service-deployment instructions for them.
Sources: none (searched: Django, Ruby on Rails, deploy; no matches)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and infrastructure provisioning do not appear anywhere in the documents.
Sources: none (searched: Terraform, Ansible, provision; no matches)

## go-22
Answer: NOT DOCUMENTED. The documents do not cover training machine learning models or running blockchain nodes; "blockchain" does not appear at all.
Sources: none (searched: machine learning, blockchain; no matches)

## go-23
Answer: NOT DOCUMENTED. The GC guide's examples use GOGC values of 100, 50 and 200, and it explains `GOGC=off`, but it never says what the default value is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy run by Google and the default first entry in `GOPROXY`, but they give no count of modules it serves.
Sources: ref/mod.md:3868-3889; doc/modules/managing-dependencies.md:560-568