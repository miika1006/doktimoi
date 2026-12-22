## go-01
Answer: No. Go has no `?:` ternary operator. Use an `if`/`else` instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build hard-to-read expressions. The `if-else` form is longer but clearer, and a language needs only one conditional control-flow construct.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1557

## go-03
Answer: Go 1.21 added the built-in `clear`. On a map it deletes all elements; on a slice it zeroes all elements. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:38, doc/go1.21.md:46-50, doc/go1.21.md:932-937

## go-04
Answer: No, not since Go 1.22. Loop variables are now created anew for each iteration, so a closure can't see a variable that a later iteration has updated. Before Go 1.22, closures shared the loop variable. In files that require Go 1.22 or newer (through go.mod or a build constraint), `vet` no longer reports these captures.
Sources: doc/faq.md:1446-1454; doc/go1.22.md:133-143

## go-05
Answer: Since Go 1.25, on Linux the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually matches the "CPU limit" option. The runtime ignores the "CPU requests" option. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or cgroup limit changes. Both behaviours turn off if you set `GOMAXPROCS` yourself, either with the environment variable or with `runtime.GOMAXPROCS`. You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: In Go 1.17, benchmarks showed about 5% better performance and about 2% smaller binaries. It was enabled for Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Go 1.18 extended it to 64-bit ARM, 64-bit PowerPC (ppc64 and ppc64le) and amd64 on all operating systems. On ARM64 and PowerPC64 the typical gain was 10% or more.
Sources: doc/go1.17.md:373-381; doc/go1.18.md:474-483

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`. Yes, since Go 1.13 you can group digits with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore can go between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44, doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, which fully supports parameterized type aliases. For now you can turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but the `aliastypeparams` setting will be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. You set it with the `GOMEMLIMIT` environment variable or with `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other memory the runtime manages. It does not cover external memory, such as mappings of the binary itself or memory managed in other languages.
Sources: doc/go1.19.md:150-154; doc/gc-guide.html:extracted-lines:139

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which enables toolchain switching. The `toolchain` directive in go.mod (new in Go 1.21) suggests a minimum toolchain, which may be newer than the strict `go` minimum. If go.mod has no `toolchain` line, it is treated as `toolchain go<go-version>`.
Sources: doc/toolchain.md:47-60, doc/toolchain.md:145-146; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21. The `-pgo` flag defaults to `-pgo=auto`, so the go command looks for a file named `default.pgo` in the main package's directory and uses it if it exists. In Go 1.20, PGO was a preview, `-pgo=auto` had to be given explicitly and required a single main package. `-pgo=off` turns PGO off.
Sources: doc/go1.21.md:180-187, doc/go1.21.md:260-268; doc/go1.20.md:151-162

## go-12
Answer: Two idle connections by default. You can change the limit with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs.
Sources: doc/database/manage-connections.md:45-54

## go-13
Answer: No. Parameter placeholders vary with the DBMS and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version (such as `vx.x.x-beta.2`) marks an alpha or beta milestone and carries no stability guarantees. Unstable versions are not subject to compatibility requirements; for example, `v1.5.0-beta` may not be compatible with `v1.5.0`.
Sources: doc/modules/version-numbers.md:146-149; ref/mod.md:130-133; doc/modules/release-workflow.md:99-101

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`.
Sources: ref/mod.md:397-401

## go-16
Answer: If no module is found, the go command tries the next entry in the `GOPROXY` list, and reports an error if no entries are left. A proxy signals that a module isn't available with a 404 or 410 status. If modules are found but none contains the package, the go command reports an error. Any error status other than 404 or 410 stops the fallback to later entries.
Sources: ref/mod.md:303-311, ref/mod.md:4467-4473, ref/mod.md:3713-3740

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). The formula is: target heap = live heap + (live heap + GC roots) × GOGC/100. Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap.
Sources: doc/gc-guide.html:extracted-lines:99-103

## go-18
Answer: `go mod init`, given the module path. In the tutorial: `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:48-59

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. The tutorial runs `go test` with the `-fuzz` flag set to `Fuzz`. The default go command settings work for most fuzzing use cases.
Sources: doc/security/fuzz/index.md:181-186; doc/tutorial/fuzz.md:304-306

## go-20
Answer: NOT DOCUMENTED. Django, Ruby and Rails appear nowhere in the documents; the only related text is general advice not to use the memory limit in execution environments you don't control.
Sources: doc/gc-guide.html:extracted-lines:203

## go-21
Answer: NOT DOCUMENTED. Terraform, Ansible and provisioning do not appear anywhere in the documents.
Sources: none

## go-22
Answer: NOT DOCUMENTED. A search found nothing on machine-learning training or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide explains GOGC, sets it through the `GOGC` environment variable or `SetGCPercent`, and uses 100 in its examples, but never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default public, Google-run module mirror (default `GOPROXY=https://proxy.golang.org,direct`) but give no number of modules served.
Sources: doc/modules/managing-dependencies.md:550-553; ref/mod.md:3868-3877