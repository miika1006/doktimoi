## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an if-else statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The if-else form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/effective_go.html:extracted-lines:1557; doc/faq.md:1306

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map, and on a slice it zeroes all the elements (it does not delete them). Go 1.21 also added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:38, 46-50, 932-937

## go-04
Answer: No, not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures could share them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing. For files that require Go 1.22 or newer (through go.mod or a per-file build constraint), `vet` no longer reports loop-variable capture in function literals.
Sources: doc/go1.22.md:24-31, 133-143; doc/faq.md:1446-1454

## go-05
Answer: Since Go 1.25, on Linux the runtime checks the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit generally corresponds to the "CPU limit" option. The runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically if the CPU count or the cgroup limit changes.
Sources: doc/go1.25.md:104-112

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, 51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature can still be disabled with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It is set with the `GOMEMLIMIT` environment variable (or with `runtime/debug.SetMemoryLimit`).
Sources: doc/go1.19.md:150-160; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default is `GOTOOLCHAIN=auto`, which is set in `$GOROOT/go.env` for standard toolchains (repackaged toolchains may change it). The `toolchain` directive in go.mod suggests a minimum toolchain, which may be newer than the `go` line's minimum. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:52-60, 208-209; doc/go1.21.md:167-176; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21, where the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it if present. `-pgo=off` turns PGO off. In Go 1.20, PGO was a preview and `-pgo=auto` had to be given explicitly.
Sources: doc/go1.21.md:180-187, 260-268; doc/go1.20.md:152-162

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary with the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A version with a pre-release suffix (such as `-beta`) is unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: ref/mod.md:130-133; doc/modules/version-numbers.md:73-75

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. ref/mod.md also documents a separate `toolchain` directive.
Sources: ref/mod.md:397-401, 629-650

## go-16
Answer: If no modules are found at a `GOPROXY` entry, the go command tries the next entry in the list, and reports an error when no entries are left. If modules are found but none contain the package, it reports an error. If several modules contain the package, it uses the one with the longest path.
Sources: ref/mod.md:303-312

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB heap + 1 MiB stacks + 1 MiB globals). Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is: new heap = (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:97-103

## go-18
Answer: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:50-60

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`, for example `go test -fuzz=Fuzz` in the tutorial. The default settings work for most fuzzing.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and the deployment advice found concerns other topics, such as memory limits in the GC guide.
Sources: doc/faq.md; doc/gc-guide.html:extracted-lines:203 (searched, no match)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear in the documents. The FAQ only notes that Docker and Kubernetes are cloud infrastructure projects written in Go.
Sources: doc/faq.md:202-219 (searched, no match)

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing about training machine learning models or running blockchain nodes.
Sources: doc/faq.md:2046-2057; doc/go1.25.md (searched, no match)

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, uses 100 in its examples (such as "42 MiB for a GOGC of 100"), and says GOGC can be set with the `GOGC` environment variable or `SetGCPercent`, or turned off with `GOGC=off`. It never states the default value.
Sources: doc/gc-guide.html:extracted-lines:93-119, 157

## go-24
Answer: NOT DOCUMENTED. The documents say Go tools download modules from proxy.golang.org (a public Google-run module mirror) by default, but give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516