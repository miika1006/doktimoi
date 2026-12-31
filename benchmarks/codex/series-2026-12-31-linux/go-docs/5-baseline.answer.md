## go-01
Answer: No. Go has no ternary operator. Use an `if`/`else` statement to assign the appropriate value.
Sources: doc/faq.md:1522-1533

## go-02
Answer: “Do not communicate by sharing memory. Instead, share memory by communicating.” Use channels so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 introduced `clear`, which deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:46-50

## go-04
Answer: Starting with Go 1.22 language semantics, each iteration creates fresh variables declared by the loop, so closures across iterations no longer share them. Earlier versions reused the same variables.
Sources: doc/go1.22.md:26-32, doc/go1.22.md:134-143

## go-05
Answer: Since Go 1.25, on Linux, `GOMAXPROCS` defaults to the lower of the available logical CPU count and the cgroup CPU bandwidth limit, if present. Kubernetes CPU limits are considered, but CPU requests are ignored. The runtime periodically updates the value unless manually overridden or disabled.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 benchmarks showed about a 5% performance improvement on `linux/amd64`, `darwin/amd64`, and `windows/amd64`. Go 1.18 expanded support to `amd64`, `arm64`, `ppc64`, and `ppc64le` on all operating systems, with typical improvements of 10% or more on ARM64 and PowerPC64.
Sources: doc/go1.17.md:373-381, doc/go1.18.md:475-483

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits and may also appear between the prefix and first digit, as in `0b_1010_0110`.
Sources: doc/go1.13.md:37-39, doc/go1.13.md:54-57

## go-08
Answer: Go 1.24. Generic type aliases were fully supported in that release, with an option to disable them using `GOEXPERIMENT=noaliastypeparams` until Go 1.25.
Sources: doc/go1.24.md:21-25

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with `GOMEMLIMIT` or programmatically with `runtime/debug.SetMemoryLimit`. It applies even when `GOGC=off`.
Sources: doc/go1.19.md:151-163

## go-10
Answer: Standard Go toolchains default to `GOTOOLCHAIN=auto`. Repackaged toolchains may differ, and the fallback is `local` when the defaults file is missing or specifies no value. The `toolchain` directive suggests a minimum toolchain for the main module when the default toolchain is older. The `go` directive sets the required minimum Go version.
Sources: doc/toolchain.md:205-212, ref/mod.md:629-634, doc/modules/gomod-ref.md:162-166

## go-11
Answer: Since Go 1.21, the default is `-pgo=auto`. The `go` command automatically enables PGO when it finds `default.pgo` in the main package’s directory.
Sources: doc/go1.21.md:181-186, doc/pgo.md:55-62

## go-12
Answer: Two idle connections by default.
Sources: doc/database/manage-connections.md:43-54

## go-13
Answer: No. Placeholders vary by database and driver. For example, the PostgreSQL `pq` driver uses `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. A beta pre-release provides no guarantees of backward compatibility or stability.
Sources: doc/modules/version-numbers.md:146-154, doc/modules/release-workflow.md:128-132

## go-15
Answer: The documented directives are `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `replace`, `exclude`, `retract`, and `ignore`. The reference’s shorter keyword list omits four directives documented separately.
Sources: ref/mod.md:397-398, ref/mod.md:477-484, ref/mod.md:629-634, ref/mod.md:652-663, doc/modules/gomod-ref.md:68-671

## go-16
Answer: If no modules are found, the `go` command tries the next `GOPROXY` entry and reports an error if none remain. If it finds modules but none contain the requested package, it reports an error. With the default public proxy, HTTP 404 or 410 triggers direct access to version control.
Sources: ref/mod.md:303-311, ref/mod.md:3878-3887

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, the root set counts, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:427-454

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:119-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, substituting your fuzz test’s name. Fuzzing runs indefinitely by default. Use `-fuzztime` to limit the duration or iteration count, for example `go test -fuzz=Fuzz -fuzztime 30s`.
Sources: doc/security/fuzz/index.md:179-194, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED. The documentation explains how to develop a RESTful Go service using Gin but provides no deployment instructions for Django or Ruby on Rails.
Sources: doc/tutorial/web-service-gin.md:1-15

## go-21
Answer: NOT DOCUMENTED. The FAQ identifies Docker and Kubernetes as cloud infrastructure projects written in Go but gives no provisioning instructions for Terraform or Ansible.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED. The documentation mentions large-scale data processing but provides no instructions for training machine learning models or running blockchain nodes.
Sources: doc/faq.md:196-198

## go-23
Answer: NOT DOCUMENTED. The GC guide uses `GOGC=100` in an example alongside values of 50 and 200, but does not identify a default value.
Sources: doc/gc-guide.html:416-451

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as a public module proxy operated by Google but gives no count of the modules it serves.
Sources: ref/mod.md:3878-3887