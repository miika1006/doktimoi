## go-01
Answer: No. Go has no ternary operator `?:`. Use an `if`/`else` statement to assign the appropriate value.
Sources: doc/faq.md:1522-1536

## go-02
Answer: Do not communicate by sharing memory. Instead, share memory by communicating. Use channels so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1308, doc/effective_go.html:2721-2733

## go-03
Answer: Go 1.21 introduced `clear`. It deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Starting with Go 1.22 language semantics, variables declared by a `for` loop are created anew for each iteration, so closures no longer share them. Earlier versions reused the same variables.
Sources: doc/go1.22.md:26-32, doc/go1.22.md:133-143

## go-05
Answer: Since Go 1.25, on Linux the runtime defaults to the lower of the available logical CPU count and the cgroup CPU bandwidth limit, if present. It periodically updates this value and ignores Kubernetes CPU requests. Manually setting `GOMAXPROCS` disables both automatic behaviors.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 benchmarks showed about 5% faster performance, initially on `linux/amd64`, `darwin/amd64`, and `windows/amd64`. Go 1.18 extended support to all operating systems on `amd64`, `arm64`, `ppc64`, and `ppc64le`, with typical gains of 10% or more on ARM64 and PowerPC64. Go 1.19 added `riscv64` with similar gains. Go 1.22 added `loong64`, and Go 1.26 added `s390x`.
Sources: doc/go1.17.md:373-381, doc/go1.18.md:474-483, doc/go1.19.md:62-67, doc/go1.22.md:882-884, doc/go1.26.md:748-750

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits and may appear between digits or immediately after the prefix, as in `0b_1010_0110`.
Sources: doc/go1.13.md:37-39, doc/go1.13.md:54-57

## go-08
Answer: Go 1.24.
Sources: doc/go1.24.md:21-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`. It applies even when `GOGC=off`.
Sources: doc/go1.19.md:151-164

## go-10
Answer: The standard default is `GOTOOLCHAIN=auto`. The `toolchain` directive suggests a toolchain when the default is older, while `go` declares the minimum required Go version. Repackaged toolchains may change the default, and a missing default falls back to `local`.
Sources: doc/toolchain.md:122-143, doc/toolchain.md:205-212, doc/modules/gomod-ref.md:219-227

## go-11
Answer: Yes, automatically when a profile is available. Since Go 1.21, `-pgo=auto` is the default, and the Go command looks for `default.pgo` in the main package's directory. Use `-pgo=off` to disable it.
Sources: doc/go1.21.md:181-186, doc/pgo.md:53-65

## go-12
Answer: Two idle connections by default. Change the limit with `DB.SetMaxIdleConns`.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database management system and driver. For example, the PostgreSQL `pq` driver uses `$1` instead of `?`.
Sources: doc/database/sql-injection.md:23-25

## go-14
Answer: No. A beta pre-release carries no stability or backward-compatibility guarantees.
Sources: doc/modules/version-numbers.md:145-154

## go-15
Answer: The module reference lists `module`, `go`, `require`, `replace`, `exclude`, and `retract`. The dedicated `go.mod` reference additionally documents `toolchain`, `godebug`, `tool`, and `ignore`.
Sources: ref/mod.md:397-398, doc/modules/gomod-ref.md:219-227, doc/modules/gomod-ref.md:253-258, doc/modules/gomod-ref.md:349-353, doc/modules/gomod-ref.md:671-679

## go-16
Answer: If no modules are found, the Go command tries the next `GOPROXY` entry and reports an error if none remain. If modules are found but none contain the package, it reports an error. A comma permits fallback only on HTTP 404 or 410, while a pipe permits fallback on any error.
Sources: ref/mod.md:294-311, ref/mod.md:4475-4482

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, the root set counts, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`.
Sources: doc/gc-guide.html:435-450

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:119-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, supplying a regular expression matching exactly one fuzz test. Other package tests run first by default. Fuzzing may continue indefinitely, so use `-fuzztime 30s` to limit it to 30 seconds.
Sources: doc/security/fuzz/index.md:75-89, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED. The supplied web-service tutorial covers developing a RESTful API with Go and Gin, without deployment instructions for Django or Ruby on Rails.
Sources: doc/tutorial/web-service-gin.md:1-16, doc/tutorial/index.html:20-122

## go-21
Answer: NOT DOCUMENTED. The supplied tutorials contain no instructions for provisioning infrastructure with Terraform or Ansible.
Sources: doc/tutorial/index.html:20-122

## go-22
Answer: NOT DOCUMENTED. The supplied tutorials contain no instructions for training machine learning models or running blockchain nodes.
Sources: doc/tutorial/index.html:20-122

## go-23
Answer: NOT DOCUMENTED. The GC guide uses `GOGC=100` as an example alongside 50 and 200 and explains how to configure it, but does not identify a default value.
Sources: doc/gc-guide.html:416-450, doc/gc-guide.html:481-491, doc/go1.19.md:151-164

## go-24
Answer: NOT DOCUMENTED. The module reference identifies `proxy.golang.org` as a public module proxy operated by Google but gives no count of modules served.
Sources: ref/mod.md:3877-3888, ref/mod.md:4500-4508