## rr-01
Answer: No, not reliably. `optimize` is only a hint, and the compiler may ignore it. For `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for that function. `rustc` still applies its own optimizations to the function, except inlining. Settings that depend on the optimization level, such as debug assertions and overflow checks, ignore this attribute and follow the crate's level.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-369

## rr-02
Answer: Use `"efiapi"`, written as `extern "efiapi"`; the docs list it as `unsafe extern "efiapi"` for extern blocks. It is the ABI for UEFI functions and is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: Auto traits such as `Send` apply to a closure only if they apply to all its captures. A closure that captures `T` by shared reference and `U` by value is `Send` only if both `&T` and `U` are `Send`. In practice that means `T` must be `Sync` (values captured by non-unique shared reference must be `Sync`) and `U` must be `Send` (values captured by move, copy, or mutable/unique reference must be `Send`).
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only as a way to recover from panics, and say nothing about thread stack size or how to change it.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. Only modules, enumerations and traits can come before `self`. `type Ty = S::self;` for a struct `S` is an error (E0223), while `m::E::self` for an enum is allowed. The same rule applies to `self` inside `use` braces.
Sources: paths.md:244-262, items/use-declarations.md:221-240

## rr-06
Answer: If a repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. The usual repetition rules also apply:
- The contents of the repetition must be able to follow what comes before.
- What comes after must be able to follow the contents.
- If the repetition can repeat (`*` or `+`), the contents must be able to follow themselves.
- Any separator must be able to follow the contents.
Sources: macros-by-example.md:716-724

## rr-07
Answer: No. Inside a procedural macro, negation can be part of an integer or float literal. But when a proc macro emits a negative literal, it is turned into two tokens, the `-` and the literal. These may be wrapped in a group with an invisible delimiter (`Delimiter::None`) when that is needed to keep parsing priority. In `macro_rules`, `-1` is likewise a separate `-` operator token followed by `1`.
Sources: procedural-macros.md:340-356, procedural-macros.md:370-374

## rr-08
Answer: A `loop` with `break` expressions diverges, and can have type `!`, only if every `break` operand diverges (for example `break panic!()` or `break loop {}`). If any `break` operand does not diverge, the loop's type is the least upper bound of the break operands (for example `i32`). A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths can bind enum variants, but they cannot import associated items, which includes a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes.
Sources: items/use-declarations.md:91-107

## rr-10
Answer: NOT DOCUMENTED. The documents do not describe declaring a minimum supported Rust version for a crate; they only say that Rust releases a new version every six weeks.
Sources: introduction.md:8-16, items/extern-crates.md:42-53

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is read as the identifier `c` followed by the string `"hello"`. A Unicode character above U+007F, such as é, is allowed in the literal and is replaced by the bytes of its UTF-8 encoding. The docs' example shows `c"æ"` being the same as `c"\xC3\xA6"`.
Sources: tokens.md:381-396, expressions/literal-expr.md:320-324

## rr-12
Answer: On Thumb1, the ARM `reg` class covers `r0` to `r7` (LLVM constraint `r`). `r7` may not be usable: on ARM the frame pointer is either `r7` or `r11` depending on the target, and the frame pointer cannot be an input or output operand. `r6` is also unsupported on ARM, because LLVM uses it internally as a base pointer. LLVM may still assign these reserved registers to `reg` operands, so assembly that uses them directly needs care.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-861, inline-assembly.md:878-888

## rr-13
Answer:
- **Macro:** yes, it is an error. Names in imports and macro invocations cannot be resolved through a glob import when another candidate exists in an outer scope, so `ambig!()` fails with E0659 ("is ambiguous").
- **Constant:** no error. These ambiguity errors only apply to expansion-time resolution. For a constant, the inner glob import wins, so `AMBIG == 1` comes from the glob module.
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-327

## rr-14
Answer: It does not compile. The next variant would implicitly get 256, which overflows the `u8` representation.
Sources: items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The documents say nothing about tail-call guarantees for recursive calls; they only list a WebAssembly `tail-call` target feature and describe rules for stack use in inline assembly.
Sources: attributes/codegen.md:885-890, inline-assembly.md:1351-1355

## rr-16
Answer: No, unless the type can be copied. Mixing move bindings and `ref` bindings in one pattern partly moves the struct, and the struct cannot be used afterwards. For example, after `let Person { name, ref age } = person;`, using `person` or `person.name` is an error.
Sources: patterns.md:342-359

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. Examples include `()`, `!`, and `impl std::process::Termination` (for example `ExitCode::SUCCESS`). `main` may not take arguments, may not declare trait or lifetime bounds, and may not have where clauses, so generic bounds are not allowed.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153-155

## rr-18
Answer: In general, prefer a constant. Choose a static only if one of these is true:
- You are storing a large amount of data.
- You need the single-address property of statics.
- You need interior mutability.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary. Errors propagated with `?` (and `return`) become the output of the future, not of the surrounding function. `break` and `continue` cannot jump out of an async block, so a `break` inside one within a `loop` is an error (E0267).
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents do not describe `HashMap` iteration order; they only use `HashMap` in `use` examples and say that changing keys while they are in the map is a logic error.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: writing `extern crate std` in the crate or in any of its dependencies is still valid and links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. `export_name` is an unsafe attribute and is normally written `#[unsafe(export_name = "...")]`, because a custom symbol name can collide with another symbol and cause undefined behavior. Before the 2024 edition, however, it may be used without the `unsafe` wrapper, so a 2021-edition crate does not need it.
Sources: abi.md:159-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. The docs note this is useful when you only need the crate's macros. The attribute may only be applied to an `extern crate` declaration. `rustc` ignores it anywhere else and warns with a lint, and this may become an error in the future.
Sources: items/extern-crates.md:64-88

## rr-24
Answer: No. All closures implement `FnOnce`, and a `move` closure can still implement `Fn` or `FnMut`. Which traits a closure implements depends on what it does with the captured values, not on how it captures them. A closure that does not move out of its captures implements `FnMut`, and one that also does not mutate them implements `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of the enum's variants is itself marked `#[non_exhaustive]`; `#[non_exhaustive]` on the enum alone does not prevent `as` casts. If even one variant is non-exhaustive, a numeric cast from another crate is an error.
Sources: attributes/type_system.md:172-200
