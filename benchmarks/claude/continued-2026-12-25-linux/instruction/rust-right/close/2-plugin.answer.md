## rr-01
Answer: Not by LLVM. With `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `#[optimize(speed)]` does not turn them back on for that function. `rustc` still applies its own optimizations to the function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:288-291, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`. It is the ABI for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if both captures allow it. A closure that captures a `T` by shared reference and a `U` by value gets an auto trait only if both `&T` and `U` have it. In practice this means the value captured by shared reference must be `Sync` (`&T` is `Send` only when `T: Sync`), and the value captured by move or copy must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` as a way to recover from a panic in a spawned thread; they give no default stack size and no way to change it.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. A trailing `self` must follow a path that resolves to a module, enumeration or trait. `type Ty = m::E::self;` works for an enum, but `S::self` for a struct `S` is an error (E0223). The same rule applies in `use` (`use S::{self as _}` is error E0432).
Sources: paths.md:239-260, items/use-declarations.md:221-237

## rr-06
Answer: The follow-set rules apply to every possible number of repetitions, taking separators into account:
- The contents of the repetition must be able to follow whatever comes before it.
- The token after the repetition must be able to follow the contents of the repetition.
- Because the repetition can match zero times (`*` or `?`), the token after it must also be able to follow whatever comes before the repetition.
- If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must also be able to follow themselves.
Sources: macros-by-example.md:716-724

## rr-07
Answer: No, not as a single token. Inside a procedural macro, negation is allowed as part of an integer or float literal. But when a negative literal is emitted from a proc macro, it is converted into two tokens, the `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) when that is needed to keep parsing priority. In `macro_rules` token trees, `-1` is always a separate `-` operator followed by `1`.
Sources: procedural-macros.md:339-373

## rr-08
Answer: Only when every `break` operand diverges, for example `break loop {}` or `break panic!()`. If even one break operand does not diverge (such as `break 123i32`), the loop does not diverge and its type is the least upper bound of the break operands. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:41-45

## rr-09
Answer: No. `use` paths can import enum variants, but they cannot import associated items, and an associated constant is an associated item.
Sources: items/use-declarations.md:91-104, items/traits.md:24-25

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and how to find the Reference for older versions; they do not say how a crate declares its minimum supported Rust version.
Sources: introduction.md:8-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the identifier `c` followed by the string `"hello"`, so it does not compile. Characters above U+007F, such as é, are replaced with the bytes of their UTF-8 encoding. For example, `c"æ"` equals `c"\xC3\xA6"`.
Sources: tokens.md:381-396

## rr-12
Answer: On Thumb1, the `reg` class gives `r0` through `r7` (constraint code `r`). You can't name `r7` as an input or output when it is the frame pointer: on ARM the frame pointer is `r7` or `r11` depending on the target. `r6` is also unavailable on ARM, because LLVM uses it internally as the base pointer. In some cases LLVM may still allocate reserved registers for `reg` operands.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-861, inline-assembly.md:878-888

## rr-13
Answer: For a macro, yes, it is an error (E0659, "ambig is ambiguous"). In imports and macro invocations, a name may not be resolved through a glob import when another candidate exists in an outer scope. For a constant, no. These ambiguity errors only happen during expansion-time resolution, so the constant resolves to the inner glob import without error (in the example, `AMBIG == 1`).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It is a compile error. A variant without a given value would get 256, which overflows `u8`. It is an error to leave a discriminant unspecified when the previous discriminant is the maximum value for the discriminant's size.
Sources: items/enumerations.md:215-230

## rr-15
Answer: NOT DOCUMENTED. The documents say nothing about tail-call guarantees; the only related mention is the WebAssembly `tail-call` target feature.
Sources: attributes/codegen.md:885-890, items/functions.md:114-131

## rr-16
Answer: Not as a whole. Mixing move bindings and `ref` bindings in one pattern partially moves the struct, and the struct can't be used afterwards. In the example `let Person { name, ref age } = person;`, using `person` or `person.name` is an error. This applies only if the type is not `Copy`.
Sources: patterns.md:342-359

## rr-17
Answer: The return type must implement the `Termination` trait, for example `()`, `!`, or `impl Termination`. `main` must take no arguments and must not declare trait or lifetime bounds or where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Choose a `static` when you store large amounts of data, need the single-address property of statics, or need interior mutability. A `const` has no fixed memory location and is inlined wherever it is used.
Sources: items/static-items.md:132-138, items/constant-items.md:10-14

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function. `break` and `continue` can't be used to leave an async block, so `break` inside one is error E0267.
Sources: expressions/block-expr.md:196-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in a note that changing keys while they are in it is a logic error; they say nothing about iteration order.
Sources: behavior-not-considered-unsafe.md:28, items/use-declarations.md:41-62

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and makes the crate use the `core` prelude. It does not prevent the standard library from being linked: writing `extern crate std` in the crate or any dependency will link `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`. The attribute is still unsafe in nature, because a custom symbol name can collide with another symbol and cause undefined behavior. The recommended form is `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-182

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. In other positions `rustc` ignores it but lints against it, and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-93

## rr-24
Answer: No. Every closure implements `FnOnce`. A `move` closure can still implement `Fn` or `FnMut`, because the traits depend on what the closure does with its captured values, not on how it captures them. It is limited to `FnOnce` only if it moves out of a captured variable.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is marked `#[non_exhaustive]`. A `#[non_exhaustive]` enum can still be cast with `as`. But if it contains even one non-exhaustive variant, casting it from another crate is an error.
Sources: attributes/type_system.md:171-201
