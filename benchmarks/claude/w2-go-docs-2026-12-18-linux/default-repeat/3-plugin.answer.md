The documents answer 19 of the 24 questions. Five are not documented: go-20 to go-24 (Django/Rails, Terraform/Ansible, machine learning/blockchain, the default GOGC value, and how many modules the proxy serves).

## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build impenetrably complex expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than sharing variables.
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. On a map it deletes all elements; on a slice it zeroes all elements (it does not delete them). The matching new `reflect.Value.Clear` method clears a map or zeros a slice in the same way.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: No, not since Go 1.22. Before 1.22, a for loop's variables were created once and updated on each iteration, so closures shared them (the FAQ's workaround was to pass the variable to the closure as an argument). In Go 1.22 each iteration creates new variables, to avoid accidental sharing. `vet` therefore no longer reports such references in files that require Go 1.22 or newer, whether through go.mod or a per-file build constraint.
Sources: doc/go1.22.md:25-30; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: Starting in Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the cgroup the process runs in. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the lower limit. In Kubernetes this generally corresponds to the "CPU limit" option. The runtime does not consider the "CPU requests" option. On all OSes, the runtime also periodically updates GOMAXPROCS if the number of CPUs or the cgroup limit changes. Previously the default was `runtime.NumCPU` at startup.
Sources: doc/go1.25.md:100-121

## go-06
Answer: In Go 1.17, benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-381

## go-07
Answer: The prefix `0b` or `0B` (for example `0b1011`), added in Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the literal prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, where a type alias may be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 added the soft memory limit. It is set with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and other memory the runtime manages, and it is respected even when `GOGC=off`. Small limits (tens of MB or less) are less likely to be respected.
Sources: doc/go1.19.md:147-172; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables automatic toolchain switching. The `toolchain` directive in go.mod declares a suggested toolchain, which cannot be lower than the `go` line. It only takes effect when the module is the main module and the default toolchain is older than the suggested one. The `go` line itself sets the minimum required Go version.
Sources: doc/toolchain.md:6-60; ref/mod.md:629-634

## go-11
Answer: Yes, as of Go 1.21 the `-pgo` build flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. Most programs see a 2–7% improvement.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two. By default an `sql.DB` keeps two idle connections; you can change this with `DB.SetMaxIdleConns`. Idle connections stay in the pool until needed unless you also set `DB.SetConnMaxIdleTime`.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Parameter placeholders vary by DBMS and driver. For example, the pq driver for Postgres needs `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:5-12; doc/database/sql-injection.md:10-16

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` signals a milestone like alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-75; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:97-101

## go-15
Answer: The lexical section lists `module`, `go`, `require`, `replace`, `exclude` and `retract` as the allowed keywords. The documents are not fully consistent, though. The grammar in the same file also includes `tool` and `ignore` directives, and other sections describe `toolchain` and `godebug` directives.
Sources: ref/mod.md:397-398; ref/mod.md:471-485; ref/mod.md:629-634; doc/modules/gomod-ref.md:253-256

## go-16
Answer: A 404 (Not Found) or 410 (Gone) response means the proxy doesn't have the module. If that proxy's URL in `GOPROXY` is followed by a comma, the go command moves on to the next entry in the list; any other error is terminal. If the URL is followed by a pipe (`|`), it moves on after any error. The default is `https://proxy.golang.org,direct`, which does not fall back to `direct` on other errors.
Sources: ref/mod.md:4464-4480; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap plus 2 MiB of GC roots). The formula is new heap = (live heap + GC roots) × GOGC / 100. Yes, the root set counts, but only as of Go 1.18; before that only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init <module-path>`. In the tutorial this is `go mod init example.com/hello`, which prints "go: creating new go.mod: module example.com/hello".
Sources: doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The `-fuzz` flag takes a regex that matches a single fuzz test. By default, the package's other tests run first, and fuzzing continues until it finds a failing input or you cancel it. Without `-fuzz`, fuzz tests run like unit tests on their seed corpus only. Optional flags:
- `-fuzztime`: default runs indefinitely
- `-fuzzminimizetime`: default 60s
- `-parallel`: default `$GOMAXPROCS`

Fuzzing should run on a platform with coverage instrumentation (AMD64 or ARM64).
Sources: doc/security/fuzz/index.md:74-93; doc/security/fuzz/index.md:97-105; doc/security/fuzz/index.md:181-199

## go-20
Answer: NOT DOCUMENTED. Django and Ruby on Rails do not appear in the documentation; the closest material is unrelated deployment notes, such as advice on memory limits and caution about using generics in production.
Sources: none (searched the whole index; no source mentions django, ruby or rails)

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear in any source.
Sources: none

## go-22
Answer: NOT DOCUMENTED. "Blockchain" appears in no source, and nothing covers training machine learning models; the only related mention is that models and other large assets usually don't belong in module zip files.
Sources: ref/mod.md:3595-3606

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC (the target-heap formula, examples at 50/100/200, setting it via the `GOGC` variable or `SetGCPercent`, and `GOGC=off`), but it never states the default value.
Sources: doc/gc-guide.html:extracted-lines:72-119; doc/go1.19.md:147-172

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public Google-run module mirror that the go command uses by default, but they give no count of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3507-3516; doc/go1.13.md:23-30