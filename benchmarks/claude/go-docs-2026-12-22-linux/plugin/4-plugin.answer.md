## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left `?:` out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map and zeroes all elements of a slice.
Sources: doc/go1.21.md:46-51; doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Before that, the variables declared by a `for` loop were created once and updated on each iteration. In Go 1.22, each iteration creates new variables, which avoids accidental sharing bugs. Before Go 1.22, the workaround was to pass the variable to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This applies from Go 1.25:
- On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes, this limit generally corresponds to the "CPU limit" option.
- The runtime ignores the "CPU requests" option.
- On all operating systems, the runtime periodically updates `GOMAXPROCS` if the number of CPUs or the cgroup limit changes.
- Both behaviours are turned off if `GOMAXPROCS` is set manually, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:373-382

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011` (supported since Go 1.13). Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24. A type alias can now be parameterized like a defined type. In 1.24 the feature could still be turned off with `GOEXPERIMENT=noaliastypeparams`, but that setting was to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit is respected even when `GOGC=off`.
Sources: doc/go1.19.md:150-166; doc/gc-guide.html:extracted-lines:129-157

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on toolchain switching. The `toolchain` directive in go.mod suggests a toolchain, and its version cannot be lower than the `go` directive's version. It only takes effect when the module is the main module and the default toolchain is older than the suggested one.
Sources: doc/toolchain.md:47-60; ref/mod.md:629-650

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it to build that program. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:181-187; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-26; doc/database/prepared-statements.md:9-12

## go-14
Answer: No. A version with a pre-release suffix counts as unstable and has no compatibility requirements. For example, `v1.5.0-beta` may not be compatible with `v1.5.0`. The same applies to any version with major version 0.
Sources: ref/mod.md:130-133

## go-15
Answer: The allowed keywords are `module`, `go`, `toolchain`, `godebug`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. The EBNF grammar lists module, go, tool, ignore, require, exclude, replace and retract. The reference documents `toolchain` and `godebug` in their own sections. Adjacent lines with the same keyword can be grouped into a block.
Sources: ref/mod.md:337-360; ref/mod.md:471-486; ref/mod.md:629-660

## go-16
Answer: The go command tries each proxy in `GOPROXY` in order until it gets a successful response or a terminal error. A proxy signals that it doesn't have the module by returning 404 (Not Found) or 410 (Gone).
- If a URL is followed by a comma, the go command moves to the next entry only after a 404 or 410. Any other error is terminal.
- If a URL is followed by a pipe (`|`), it moves to the next entry after any error, including timeouts.

The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:4466-4503; ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (8 MiB live heap plus 1 MiB stacks plus 1 MiB globals). The formula is: Target heap = Live heap + (Live heap + GC roots) × GOGC/100. So yes, the root set counts, but only since Go 1.18. Before that, only the live heap was counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init`, given the module path, for example `go mod init example/hello`.
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz=Fuzz`, or `go test -fuzz={FuzzTestName}`. Without `-fuzztime`, it runs until it finds a failing input or you stop it with Ctrl-C. `-fuzztime 30s` limits the run to 30 seconds. Plain `go test`, without `-fuzz`, runs only the seed inputs. Fuzz tests must be in `*_test.go` files.
Sources: doc/tutorial/fuzz.md:293-310; doc/tutorial/fuzz.md:676-698; doc/security/fuzz/index.md:43; doc/security/fuzz/index.md:181-186

## go-20
Answer: NOT DOCUMENTED. Neither Django nor Ruby on Rails appears anywhere in the documents.
Sources: doc/faq.md:371-395; doc/jsonv2-migration.md:248-255

## go-21
Answer: NOT DOCUMENTED. Neither Terraform nor Ansible appears anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents contain nothing relevant on machine learning, and "blockchain" does not appear in them.
Sources: doc/index.html:extracted-lines:273-277

## go-23
Answer: NOT DOCUMENTED. I found no passage that states GOGC's default. The GC guide uses GOGC=100 in its examples and explains the formula, but does not call 100 the default.
Sources: doc/gc-guide.html:extracted-lines:93-107; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The documents give no module count. They only say that `GOPROXY` defaults to `https://proxy.golang.org,direct`, a public module proxy run by Google.
Sources: ref/mod.md:3868-3877; doc/modules/managing-dependencies.md:560-568