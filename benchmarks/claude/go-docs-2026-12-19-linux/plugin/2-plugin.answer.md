## go-01
Answer: No. Go has no ternary `?:` operator. Use an `if`/`else` statement instead: `if expr { n = trueVal } else { n = falseVal }`. The designers left it out because they had seen it used too often to build impenetrably complex expressions; the `if-else` form is longer but clearer.
Sources: doc/faq.md:1524-1540

## go-02
Answer: "Do not communicate by sharing memory; instead, share memory by communicating."
Sources: doc/faq.md:1306; doc/effective_go.html:extracted-lines:1549-1561

## go-03
Answer: Go 1.21 added the built-in `clear`. It deletes all elements from a map and zeroes all elements of a slice. The same release added `reflect.Value.Clear`, which does the same thing.
Sources: doc/go1.21.md:36-50; doc/go1.21.md:932-938

## go-04
Answer: Not since Go 1.22. Before that, a "for" loop's variables were created once and updated on each iteration. From Go 1.22, each iteration creates new variables to avoid accidental sharing bugs. Because of this, `vet` no longer reports function literals that reference loop variables in files that require Go 1.22 or newer (through go.mod or a build constraint). Under the older behaviour, you bind the current value by passing the variable to the closure as an argument.
Sources: doc/go1.22.md:26-33; doc/go1.22.md:129-143; doc/faq.md:1481-1494

## go-05
Answer: This is the Go 1.25 behaviour. On Linux, the runtime looks at the CPU bandwidth limit of the process's cgroup. If that limit is lower than the number of logical CPUs, GOMAXPROCS defaults to the limit. In Kubernetes this usually corresponds to the "CPU limit" option. On all OSes, the runtime also updates GOMAXPROCS from time to time when the CPU count or the cgroup limit changes. The Kubernetes "CPU requests" option is ignored. Both behaviours turn off if you set GOMAXPROCS yourself (the environment variable or `runtime.GOMAXPROCS`). You can also turn them off with `GODEBUG` `containermaxprocs=0` and `updatemaxprocs=0`.
Sources: doc/go1.25.md:104-118

## go-06
Answer: Go 1.17 benchmarks showed performance improvements of about 5% and binaries about 2% smaller. It was enabled on Linux, macOS and Windows on 64-bit x86 (`linux/amd64`, `darwin/amd64`, `windows/amd64`). Adapter functions can add a very small overhead when assembly is called indirectly through a func value, or when Go is called from assembly.
Sources: doc/go1.17.md:373-403

## go-07
Answer: Use the prefix `0b` or `0B` (for example `0b1011`), available since Go 1.13. Yes, digits can be grouped with underscores, as in `0b_1010_0110` or `1_000_000`. An underscore may appear between any two digits, or between the prefix and the first digit.
Sources: doc/go1.13.md:37-57

## go-08
Answer: Since Go 1.24, where a type alias can be parameterized like a defined type. In 1.24 you can still disable it with `GOEXPERIMENT=noaliastypeparams`, but that setting is due to be removed in Go 1.25.
Sources: doc/go1.24.md:20-25

## go-09
Answer: Go 1.19 introduced it. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. The limit covers the Go heap and all other runtime-managed memory. It works together with GOGC and is still respected when `GOGC=off`.
Sources: doc/go1.19.md:150-166

## go-10
Answer: The default `GOTOOLCHAIN` is `auto`, which turns on automatic toolchain switching. The `toolchain` directive sets a suggested minimum toolchain, which may be newer than the strict minimum set by the `go` line. If there is no `toolchain` line, the module is treated as if it had `toolchain goV`, where V comes from the `go` line.
Sources: doc/toolchain.md:47-60; doc/toolchain.md:124-147; doc/go1.21.md:167-176

## go-11
Answer: Yes, since Go 1.21: the `-pgo` flag defaults to `-pgo=auto`. If a file named `default.pgo` is in the main package's directory, the go command uses it for profile-guided optimization. PGO was a preview in Go 1.20.
Sources: doc/go1.21.md:180-186; doc/go1.21.md:260-268

## go-12
Answer: Two idle connections by default. You can change this with `DB.SetMaxIdleConns`. Raising it can avoid frequent reconnects in highly parallel programs, and `SetConnMaxIdleTime` can release the extra connections later.
Sources: doc/database/manage-connections.md:45-67

## go-13
Answer: No. Placeholders vary by DBMS and driver. For example, the pq driver for Postgres requires `$1` instead of `?`.
Sources: doc/database/prepared-statements.md:9-12; doc/database/sql-injection.md:23-25

## go-14
Answer: No. A pre-release version such as `vx.x.x-beta.2` marks a milestone like an alpha or beta and carries no stability guarantees.
Sources: doc/modules/version-numbers.md:73-79; doc/modules/version-numbers.md:146-149; doc/modules/release-workflow.md:99-101

## go-15
Answer: The allowed keywords are `module`, `go`, `require`, `replace`, `exclude` and `retract`. A keyword can be factored out of adjacent lines into a block. Separately, the toolchain document describes a `toolchain` line in go.mod.
Sources: ref/mod.md:339-358; ref/mod.md:398-399; doc/toolchain.md:135-147

## go-16
Answer: If no module is found at one `GOPROXY` entry, the go command tries the next entry. If no entries are left, it reports an error. If modules are found but none contains the package, it reports an error. With a comma separator, it falls back only after a 404 or 410 response; with a pipe, it falls back after any error, including timeouts. The default is `https://proxy.golang.org,direct`: it tries the Google mirror first, then a direct connection.
Sources: ref/mod.md:303-326; ref/mod.md:4466-4505

## go-17
Answer: 5 MiB, which is 50% of the 10 MiB of work (live heap plus GC roots). Yes, the root set counts, but only as of Go 1.18; before that GOGC counted only the live heap. The formula is target = live heap + (live heap + GC roots) × GOGC/100.
Sources: doc/gc-guide.html:extracted-lines:93-107

## go-18
Answer: `go mod init example.com/greetings`, run in the `greetings` directory. It prints "go: creating new go.mod: module example.com/greetings". The next tutorial section uses `go mod init example.com/hello`.
Sources: doc/tutorial/create-module.html:extracted-lines:24-65; doc/tutorial/call-module-code.html:extracted-lines:1-32

## go-19
Answer: Run `go test -fuzz={FuzzTestName}`; the tutorial uses `go test -fuzz=Fuzz`. By default fuzzing runs until a failing input is found or you cancel it. Optional flags:
- `-fuzztime`: default indefinitely.
- `-fuzzminimizetime`: default 60 seconds; `0` disables minimization.
- `-parallel`: default `$GOMAXPROCS`.
Sources: doc/security/fuzz/index.md:181-199; doc/security/fuzz/index.md:97-100; doc/tutorial/fuzz.md:304-310

## go-20
Answer: NOT DOCUMENTED. The documents never mention Django or Ruby on Rails.
Sources: none

## go-21
Answer: NOT DOCUMENTED. The documents never mention Terraform or Ansible.
Sources: none

## go-22
Answer: NOT DOCUMENTED. Nothing in the documents covers machine learning training or blockchain nodes.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide gives the GOGC formula and examples with GOGC set to 50, 100 and 200, but in the passages I read it never says what the default is.
Sources: doc/gc-guide.html:extracted-lines:72-107; doc/gc-guide.html:extracted-lines:527-565

## go-24
Answer: NOT DOCUMENTED. The documents describe proxy.golang.org as the default Google-run module mirror, but never say how many modules it serves.
Sources: ref/mod.md:3491-3522; doc/modules/managing-dependencies.md:550-553; doc/go1.13.md:23-30