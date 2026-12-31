## rr-01
Answer: Not with rustc. The attribute is only a hint, and the compiler may ignore it. With rustc, `-C opt-level=0` is the default, and it turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the marked function. rustc still applies its own optimizations, except inlining, to that function.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Use `extern "efiapi"`, which is the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if every capture allows it. A closure that captures `T` by shared reference and `U` by value implements the auto traits that both `&T` and `U` implement. So `&T` must be `Send`, which in practice means `T` must be `Sync`, and `U` must be `Send`. More generally, values captured by non-unique immutable reference must be `Sync`, and values captured by unique immutable or mutable reference, copy or move must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` as a way to recover from panics, and say nothing about a thread's stack size or how to change it.
Sources: panic.md:112-118, items/static-items.md:2-88

## rr-05
Answer: No. A struct cannot be the parent of `self`, so `type Ty = S::self;` is error E0223. Modules, enumerations and traits can be parents of `self`, so `m::E::self` works for an enum.
Sources: paths.md:244-262

## rr-06
Answer: The rules apply to every possible number of repetitions, separators included. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. Separately, the contents must be able to follow what comes before. A separator must be able to follow the contents, and with `*` or `+` the contents must be able to follow themselves.
Sources: macros-by-example.md:684-690, macros-by-example.md:716-724

## rr-07
Answer: No. Inside procedural macros a negative number such as `-1` can be part of an integer literal. But when a proc macro emits a negative literal, it is converted into two tokens, the `-` and the literal. The two may be wrapped in a group with no visible delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` tokens, the minus sign is never part of the literal.
Sources: procedural-macros.md:339-380

## rr-08
Answer: Only when every `break` operand diverges. If any break operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands. For example, `break 123i32` makes the loop's type `i32`, so the "expected `!`" error follows. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items, generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported. For example, `use m::E::C;` for an associated constant fails with E0432, while `use m::E::V;` works.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-112

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and where to find the Reference for older versions. Nothing covers declaring a crate's minimum supported Rust version.
Sources: introduction.md:10-16, crates-and-source-files.md:2-33

## rr-11
Answer: C string literals are only accepted in the 2021 edition and later. In earlier editions, `c""` is lexed as two tokens, `c ""`. A C string literal may contain Unicode characters above U+007F, such as `é`. Each one is replaced by the bytes of its UTF-8 encoding.
Sources: tokens.md:381-396

## rr-12
Answer: On Thumb1, the `reg` class (constraint `r`) covers `r0` to `r7`. `r7` cannot be named as an operand: on ARM the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer cannot be used as an input or output. Also, the frame pointer and base pointer are reserved for LLVM, which may still allocate them for `reg` operands in some cases.
Sources: inline-assembly.md:613-616, inline-assembly.md:854-858, inline-assembly.md:886-887

## rr-13
Answer: For a macro, yes. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope, so the invocation fails with E0659 ("`ambig` is ambiguous"). For a constant, no. These ambiguity errors only apply at expansion time. When a constant is resolved later, multiple candidates are not an error, and the nearest one is used: the glob import in the inner block.
Sources: names/name-resolution.md:229-230, names/name-resolution.md:264-326

## rr-14
Answer: It is a compile error. A variant with no value gets the previous discriminant plus one, which would be 256 and overflow `u8`. It is an error to leave a discriminant unspecified when the previous one is the largest value for the discriminant's size.
Sources: items/enumerations.md:180-183, items/enumerations.md:213-230

## rr-15
Answer: NOT DOCUMENTED. The documents do not mention tail-call elimination. The only related item is the `tail-call` target feature for WebAssembly.
Sources: attributes/codegen.md:890, attributes/limits.md:8-45

## rr-16
Answer: Not as a whole. In `let Person { name, ref age } = person;`, `name` is moved out and `age` is borrowed. After that, using `person` as a whole, or `person.name`, is an error because of the partial move.
Sources: patterns.md:345-359

## rr-17
Answer: `main` may return any type that implements the `Termination` trait, such as `()`, `!` or `impl Termination`. It must take no arguments, and it may not declare trait or lifetime bounds or have a where clause.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Use a static only when you store large amounts of data, need the single-address property of statics, or need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. `?` (and `return`) only affect the output of the future, not the enclosing function. `break` and `continue` cannot be used to leave an async block, so `break` inside one is error E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents only mention `HashMap` in passing, for example that changing keys while they are in the map makes the program erroneous. Iteration order is not covered.
Sources: behavior-not-considered-unsafe.md:28, items/use-declarations.md:41-60

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. If the crate or one of its dependencies still writes `extern crate std`, `std` is linked into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. `export_name` is an unsafe attribute because a custom symbol name can collide with another symbol. But before the 2024 edition it may be used without the `unsafe` qualification, so in 2021 it is not required.
Sources: abi.md:172-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. rustc ignores it in other positions but warns about it, and this may become an error later. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-95

## rr-24
Answer: No. Every closure implements `FnOnce`. Which other call traits it implements depends on what it does with captured values, not how it captures them. So a `move` closure can still implement `Fn` or `FnMut`, as long as it does not move out of (or mutate) its captures.
Sources: types/closure.md:634-647

## rr-25
Answer: Yes, as long as none of its variants is marked `#[non_exhaustive]`. A `#[non_exhaustive]` enum whose variants are all ordinary can be cast. If even one variant is non-exhaustive, an `as` cast from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:170-200, attributes/type_system.md:21-22
