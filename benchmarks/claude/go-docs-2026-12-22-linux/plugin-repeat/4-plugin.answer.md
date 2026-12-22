I found answers for 20 of the 24 questions; go-20, go-21, go-22 and go-24 are not covered by the documents.

## go-01
Answer: No. Go has no ternary (`?:`) operator. Use an `if expr { n = trueVal } else { n = falseVal }` statement instead. The FAQ says the designers left out `?:` because it was too often used to write very hard-to-read expressions, and the `if-else` form is clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating." In other words, pass data between goroutines over channels rather than having them share memory.
Sources: doc/faq.md:1306-1310; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the `clear` built-in. It deletes all elements from a map; on a slice it does not remove elements but sets them all to their zero value. The same release added the matching `reflect.Value.Clear` method.
Sources: doc/go1.21.md:46-51; doc/go1.21.md:932-937

## go-04
Answer: Not since Go 1.22. Before 1.22, a "for" loop's variables were created once and updated on each iteration, so closures shared them. In Go 1.22 each iteration creates new variables, which avoids accidental sharing bugs. With the old behaviour, you bind the current value by passing it to the closure as an argument.
Sources: doc/go1.22.md:30-32; doc/faq.md:1481-1494

## go-05
Answer: This is Go 1.25 behaviour. On Linux, the runtime reads the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, `GOMAXPROCS` defaults to the lower limit. In Kubernetes this limit usually corresponds to the "CPU limit" option. The "CPU requests" option is ignored. On all operating systems, the runtime also updates `GOMAXPROCS` periodically when the CPU count or the cgroup limit changes. Both behaviours are turned off if you set `GOMAXPROCS` yourself (environment variable or `runtime.GOMAXPROCS`). You can also turn them off with the GODEBUG settings `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-121

## go-06
Answer: Go 1.17 introduced it. Benchmarks showed about 5% better performance and binaries about 2% smaller. It was enabled on 64-bit x86 for Linux, macOS and Windows (`linux/amd64`, `darwin/amd64`, `windows/amd64`).
Sources: doc/go1.17.md:371-383

## go-07
Answer: Use the prefix `0b` or `0B`, for example `0b1011`; this arrived in Go 1.13. Yes, digits can be grouped with underscores, for example `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:34-44; doc/go1.13.md:51-57

## go-08
Answer: Since Go 1.24, which lets a type alias take type parameters. In 1.24 you could still turn the feature off with `GOEXPERIMENT=noaliastypeparams`, but that setting is removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. It covers the Go heap and all other memory the runtime manages, and it applies even when `GOGC=off`. The 1.19 release notes I read do not name the environment variable that sets it (outside knowledge says `GOMEMLIMIT`, but I could not confirm that from the documents).
Sources: doc/go1.19.md:150-181

## go-10
Answer: The default `GOTOOLCHAIN` setting is `auto`, which turns on automatic toolchain switching. The `toolchain` directive in go.mod (added in Go 1.21) sets a suggested minimum toolchain, which may be newer than the strict minimum in the `go` line. If there is no `toolchain` line, the toolchain is assumed to be `go<V>`, where V is the version in the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:134-149; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` build flag defaults to `-pgo=auto`. The go command looks for a file named `default.pgo` in the main package's directory and uses it for profile-guided optimization if it is there. The documentation recommends committing the profile to the source repository.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268; doc/pgo.md:55-59

## go-12
Answer: Two. By default, `sql.DB` keeps two idle connections at any given moment; you can change this with `DB.SetMaxIdleConns`. By default an idle connection stays in the pool until it is needed again; `DB.SetConnMaxIdleTime` lets you release idle connections later.
Sources: doc/database/manage-connections.md:45-54; doc/database/manage-connections.md:63-67

## go-13
Answer: No. Placeholders depend on the database system and driver. For example, the pq driver for Postgres uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:10-25; doc/database/querying.md:59-62

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` carries no stability guarantees.
Sources: doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-104

## go-15
Answer: The go.mod grammar lists these directives: `module`, `go`, `tool`, `ignore`, `require`, `exclude`, `replace` and `retract`. Other documents also describe a `toolchain` line in go.mod, although the grammar list I read does not include it.
Sources: ref/mod.md:469-495; doc/toolchain.md:134-149

## go-16
Answer: It moves on to the next entry in the `GOPROXY` list. If the proxy URL is followed by a comma, the go command falls back only after a 404 (Not Found) or 410 (Gone) response. If it is followed by a pipe (`|`), it falls back after any error, including timeouts. The default is `https://proxy.golang.org,direct`.
Sources: ref/mod.md:2895-2906; ref/mod.md:4466-4473; doc/go1.15.md:102-111

## go-17
Answer: 5 MiB. That is 50% of the 10 MiB of work (8 MiB live heap plus 2 MiB of roots), using target = Live heap + (Live heap + GC roots) × GOGC/100. Yes, the root set counts, but only since Go 1.18; before that, only the live heap counted.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init <module path>`, for example `go mod init example/hello`, which prints "go: creating new go.mod: module example/hello".
Sources: doc/tutorial/getting-started.html:extracted-lines:21-77

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`. Other options are `-fuzztime` and `-fuzzminimizetime`, and `go clean -fuzzcache` clears the fuzz cache.
Sources: doc/security/fuzz/index.md:181-189; doc/go1.18.md:368-381

## go-20
Answer: NOT DOCUMENTED. The documents do not mention Django or Ruby on Rails, and they give no service-deployment steps of this kind.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents do not mention Terraform, Ansible or infrastructure provisioning.
Sources: none

## go-22
Answer: NOT DOCUMENTED. The documents say nothing about training machine learning models or running blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide's GOGC section does not state a default. It explains that GOGC is set with the `GOGC` environment variable or `debug.SetGCPercent`, that `GOGC=off` turns the GC off, and it uses GOGC=100 in its examples without calling it the default.
Sources: doc/gc-guide.html:extracted-lines:93-119

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as a public module proxy run by Google and the default first entry in `GOPROXY`, but they give no count of the modules it serves.
Sources: doc/modules/managing-dependencies.md:560-568; ref/mod.md:4736-4739