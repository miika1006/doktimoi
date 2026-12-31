## go-01
Answer: No. Go has no ternary operator. Use `if cond { n = a } else { n = b }`.
Sources: doc/faq.md:1522-1534

## go-02
Answer: Share memory by communicating through channels. Structure the program so that only one goroutine at a time is responsible for a particular piece of data.
Sources: doc/faq.md:1297-1306

## go-03
Answer: Go 1.21 introduced `clear`. It deletes all elements from a map and sets every element of a slice to its zero value.
Sources: doc/go1.21.md:46-50

## go-04
Answer: No, starting with Go 1.22 language semantics, each iteration creates fresh variables declared by the loop. Earlier versions shared the same variables across iterations. The applicable language version depends on `go.mod` or a per-file build constraint.
Sources: doc/go1.22.md:28-32, doc/go1.22.md:135-143

## go-05
Answer: Starting in Go 1.25, Linux defaults `GOMAXPROCS` to the lower of the available logical CPU count and the cgroup CPU bandwidth limit, if present. Kubernetes CPU limits count, but CPU requests are ignored. The runtime periodically updates the value unless manually overridden or disabled through `GODEBUG`.
Sources: doc/go1.25.md:96-118

## go-06
Answer: Go 1.17 benchmarks showed about 5% better performance on `linux/amd64`, `darwin/amd64`, and `windows/amd64`. Go 1.18 extended support to all operating systems on `amd64`, `arm64`, `ppc64`, and `ppc64le`, with typical improvements of 10% or more on 64-bit ARM and PowerPC.
Sources: doc/go1.17.md:374-381, doc/go1.18.md:475-483

## go-07
Answer: Use `0b` or `0B`. Underscores may group digits between any two digits or between the prefix and first digit, as in `0b_1010_0110`.
Sources: doc/go1.13.md:37-39, doc/go1.13.md:54-57

## go-08
Answer: Go 1.24. Go 1.23 offered preview support only.
Sources: doc/go1.24.md:21-25, doc/go1.23.md:39-41

## go-09
Answer: Go 1.19 introduced the soft memory limit. Set it with the `GOMEMLIMIT` environment variable or `runtime/debug.SetMemoryLimit`.
Sources: doc/go1.19.md:151-159

## go-10
Answer: Standard Go toolchains default to `GOTOOLCHAIN=auto`. Repackaged toolchains may change this, and a missing default in `$GOROOT/go.env` means `local`. The `toolchain` directive suggests a minimum toolchain when the module is the main module and the default toolchain is older.
Sources: doc/toolchain.md:208-212, doc/go1.21.md:174-176, doc/modules/gomod-ref.md:219-223

## go-11
Answer: Since Go 1.21, `-pgo=auto` is the default. The `go` command enables profile-guided optimization when it finds `default.pgo` in the main package's directory.
Sources: doc/go1.21.md:180-186, doc/pgo.md:55-62

## go-12
Answer: Two idle connections by default.
Sources: doc/database/manage-connections.md:50-54

## go-13
Answer: No. Placeholders depend on the DBMS and driver. For example, PostgreSQL's `pq` driver requires `$1` instead of `?`.
Sources: doc/database/querying.md:59-62

## go-14
Answer: No. Beta and other pre-release milestones carry no stability guarantees.
Sources: doc/modules/version-numbers.md:148-149

## go-15
Answer: `module`, `go`, `toolchain`, `godebug`, `require`, `tool`, `ignore`, `exclude`, `replace`, and `retract`. The reference's explicit keyword list names only six, but its individual directive sections document all ten.
Sources: ref/mod.md:397-398, ref/mod.md:476-484, ref/mod.md:627-662, ref/mod.md:725-768, doc/modules/gomod-ref.md:219-253, doc/modules/gomod-ref.md:671

## go-16
Answer: If no modules are found, the `go` command tries the next `GOPROXY` entry and reports an error if none remain. If modules are found but none contain the requested package, it reports an error. Comma-separated proxies permit fallback on HTTP 404 or 410, while pipe-separated proxies permit fallback on any error.
Sources: ref/mod.md:303-311, doc/go1.15.md:102-111

## go-17
Answer: 5 MiB of new memory. Since Go 1.18, GOGC includes the root set, so the calculation is `(8 + 1 + 1) × 50% = 5 MiB`. Earlier versions counted only the live heap.
Sources: doc/gc-guide.html:435-451

## go-18
Answer: `go mod init example/hello`
Sources: doc/tutorial/getting-started.html:123-126

## go-19
Answer: Run `go test -fuzz=FuzzTestName`, substituting your fuzz test's name. Fuzzing runs indefinitely by default. Use `-fuzztime 30s` to limit it to 30 seconds.
Sources: doc/security/fuzz/index.md:181-196, doc/tutorial/fuzz.md:695-699

## go-20
Answer: NOT DOCUMENTED. The supplied tutorial covers developing a RESTful web service with Go and Gin but provides no deployment instructions for Django or Ruby on Rails.
Sources: doc/tutorial/web-service-gin.md:1-15

## go-21
Answer: NOT DOCUMENTED. The FAQ identifies Docker and Kubernetes as cloud infrastructure projects written in Go but gives no provisioning instructions for Terraform or Ansible.
Sources: doc/faq.md:200-206

## go-22
Answer: NOT DOCUMENTED. The supplied documentation provides no instructions for training machine learning models or running blockchain nodes in Go.
Sources: none

## go-23
Answer: NOT DOCUMENTED. The GC guide uses GOGC values of 50, 100, and 200 as examples and explains how to configure GOGC without specifying its default value.
Sources: doc/gc-guide.html:435-446, doc/gc-guide.html:480-490, doc/go1.19.md:159-163

## go-24
Answer: NOT DOCUMENTED. The documentation identifies `proxy.golang.org` as a public module proxy operated by Google but gives no count of the modules it serves.
Sources: ref/mod.md:3879-3887, doc/modules/managing-dependencies.md:551-567