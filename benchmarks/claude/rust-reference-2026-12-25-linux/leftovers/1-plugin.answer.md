I've gathered the evidence I need and am writing up the 25 answers now. The documents answer 21 of them; rr-04, rr-10, rr-15 and rr-20 are not covered.

## rr-01
Answer: Not by LLVM. For `rustc`, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for the function it is on. `rustc` still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`. It is the ABI used for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if the shared-reference capture and the by-value capture both allow it. The value captured by shared reference (`T`) must be `Sync`, because `&T` is `Send` only when `T: Sync`. The value captured by move (`U`) must be `Send`. In general, a closure is `Send` if every value captured by non-unique immutable reference is `Sync`, and every value captured by unique immutable reference, mutable reference, copy or move is `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for panic recovery in a spawned thread and say nothing about thread stack sizes.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` gives error E0223. Enumerations, modules and traits can be parents of `self`, for example `m::E::self`.
Sources: paths.md:244-262

## rr-06
Answer: If the repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. It must also be able to follow the contents of the repetition. In addition, a separator must be able to follow the contents, and with `*` or `+` the contents must be able to follow themselves. These rules apply to every possible number of expansions.
Sources: macros-by-example.md:716-724, macros-by-example.md:689-690

## rr-07
Answer: Not necessarily. Inside a proc macro, negation can be part of an integer or float literal. But when a proc macro emits a negative literal, it is converted into two tokens, `-` and the literal, possibly wrapped in a group with an invisible delimiter (`Delimiter::None`) to keep parsing priorities. In `macro_rules`, `-1` is never one literal token; `-` is a separate operator token.
Sources: procedural-macros.md:339-356, procedural-macros.md:363-374

## rr-08
Answer: A `loop` with `break` expressions diverges only if all of its `break` operands diverge, for example `break loop {}` or `break panic!()`. If any `break` operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands (for example `i32`, not `!`). A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items. Enum variants can be imported, but `use m::E::C;` for an associated constant fails as an unresolved import (E0432). You can still refer to the constant in an expression, such as `m::E::C`, which is resolved during type-relative resolution.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-111

## rr-10
Answer: NOT DOCUMENTED. The documents only describe the six-week release cycle and where to find older versions of the Reference; they never explain how to declare a minimum supported Rust version.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c` and `"hello"`. Characters above U+007F, such as `é`, are allowed and are replaced by the bytes of their UTF-8 encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM (Thumb1), the `reg` class covers `r[0-7]` (constraint code `r`). You cannot name `r7` as an operand when it is the frame pointer: on ARM the frame pointer is `r7` or `r11` depending on the target, and it cannot be used as an input or output. Also, `r6` is unsupported because LLVM uses it internally as a base pointer. LLVM may still allocate reserved registers for `reg` operands.
Sources: inline-assembly.md:613-615, inline-assembly.md:854-860, inline-assembly.md:886-887

## rr-13
Answer: For a macro, yes. Names in imports and macro invocations cannot be resolved through a glob import when another candidate exists in an outer scope, so the invocation is an "ambiguous" error (E0659). For a constant used in an expression, no. These ambiguity errors are specific to expansion-time resolution, and the constant is resolved later during primary resolution, where the closest candidate (the glob import in the inner block) wins.
Sources: names/name-resolution.md:229-230, names/name-resolution.md:264-326

## rr-14
Answer: Compile error. A variant with no value gets the previous discriminant plus one, which here would be 256 and overflows `u8`. It is an error to have an unspecified discriminant when the previous one is already the maximum for the discriminant's size.
Sources: items/enumerations.md:180-183, items/enumerations.md:214-222

## rr-15
Answer: NOT DOCUMENTED. Tail calls appear only as the WebAssembly `tail-call` target feature; the documents give no guarantee about stack use for recursive calls in tail position.
Sources: attributes/codegen.md:890, attributes/limits.md:8-45

## rr-16
Answer: Not as a whole. After `let Person { name, ref age } = person;`, `name` has been moved out of `person` and `age` is borrowed. Using `person` as a whole, or `person.name`, is an error because of the partial move.
Sources: patterns.md:345-359

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. Examples are `()`, `!` and `impl std::process::Termination`. `main` must take no arguments, must not declare trait or lifetime bounds, and must not have where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Use a static when large amounts of data are stored, when you need the single-address property of statics, or when you need interior mutability. Constants are inlined wherever they are used and are not guaranteed to refer to the same address.
Sources: items/static-items.md:134-138, items/constant-items.md:13-14

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function. `break` and `continue` cannot branch out of an async block; doing so is error E0267.
Sources: expressions/block-expr.md:198-213

## rr-20
Answer: NOT DOCUMENTED. `HashMap` appears only in `use` examples and in a note about logic errors from modifying keys; iteration order is never mentioned.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: `extern crate std` in the crate or in one of its dependencies will still link `std`.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe` qualification. The attribute is unsafe because a custom symbol name can collide with another symbol and lead to undefined behavior.
Sources: abi.md:172-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` item, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. In other positions, `rustc` ignores it but warns through a lint, and this may become an error in the future. Only the first use on an item has effect.
Sources: items/extern-crates.md:64-93

## rr-24
Answer: No. `move` closures can still implement `Fn` or `FnMut`. The traits a closure implements depend on what it does with captured values, not on how it captures them. Every closure implements `FnOnce`. One that does not move out of captures is `FnMut`, and one that also does not mutate them is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as no variant is itself marked `#[non_exhaustive]`. An enum marked `#[non_exhaustive]` with ordinary variants can still be cast. If any variant is non-exhaustive, an `as` cast from another crate is an error. Within the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:170-200, attributes/type_system.md:21-22