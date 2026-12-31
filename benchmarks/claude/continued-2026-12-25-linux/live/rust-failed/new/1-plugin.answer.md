## rr-01
Answer: No, not by LLVM. With rustc's default `-C opt-level=0`, LLVM optimizations are turned off for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the function that carries it. rustc still applies its own optimizations to that function, except inlining. The attribute is only a hint in any case, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"` (an extern block would be written `unsafe extern "efiapi"`). It is the ABI for UEFI functions and is available only on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if both `&T` (the value held by shared reference) and `U` (the value held by move) are `Send`. In practice, everything captured by shared reference must be `Sync`, and everything captured by move, copy, unique immutable reference or mutable reference must be `Send`. This is because the standard library implements `Send` for `&T` only when `T` is `Sync`.
Sources: special-types-and-traits.md:156-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for panic recovery and for `move` closures, and say nothing about thread stack sizes.
Sources: panic.md:106-118, types/closure.md:816-819

## rr-05
Answer: No. Only modules, enums and traits can be the parent of `self` in a path. `type Ty = S::self;` for a struct is an error (E0223), while `m::E::self` for an enum is allowed. The same restriction applies to `self` inside `use` braces.
Sources: paths.md:244-262, items/use-declarations.md:221-242

## rr-06
Answer: Because a `*` or `?` repetition can match zero times, the token after the repetition must be able to follow whatever comes before the repetition. It must also be able to follow the repetition's contents. Further rules apply too: the contents must be able to follow what comes before them; a separator must be able to follow the contents; and with `*` or `+`, the contents must be able to follow themselves. Each fragment must also be followed by a token from that fragment's allowed follow set.
Sources: macros-by-example.md:684-724

## rr-07
Answer: No. When a procedural macro emits a negative literal, it is converted into two tokens, `-` and the literal. These may be wrapped in a group with no visible delimiters (`Delimiter::None`) when that is needed to keep the parsing priority. Inside a procedural macro's own token trees, `-1` can be part of an integer or float literal. In `macro_rules` tokens, the minus sign is always a separate operator token.
Sources: procedural-macros.md:334-376

## rr-08
Answer: A `loop` that has `break` expressions diverges only if every `break` operand diverges, as in `break loop {}` or `break panic!()`. In that case it can have type `!`. If even one `break` operand does not diverge, for example `break 123i32`, the loop does not diverge, and its type is the least upper bound of the break operands. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items, which include associated constants. Paths through `Self`, generic parameters and local variables are not allowed either. Enum variants can be imported. An associated constant has to be resolved later, during type-relative resolution: `use m::E::C;` fails with E0432, but writing `m::E::C` in an expression works.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-112

## rr-10
Answer: NOT DOCUMENTED. The documents only explain that Rust releases every six weeks and that the Reference for older versions is published under URLs with the version number. They do not say how to declare a minimum supported Rust version for a crate.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions `c""` is lexed as the identifier `c` followed by the string `""`, and `cr""` is likewise split. A character above U+007F, such as é, is allowed and is replaced by the bytes of its UTF-8 encoding: `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent. The C string itself has no defined encoding.
Sources: tokens.md:381-396, tokens.md:416-421

## rr-12
Answer: On Thumb1, the `reg` class covers `r0` to `r7` (constraint code `r`). `r7` cannot be named as an input or output operand, because on ARM the frame pointer is either `r7` or `r11` depending on the target. `r6` cannot be used either, because LLVM uses it internally as a base pointer. LLVM may still allocate reserved registers for `reg` operands in some cases, so assembly that uses them should be careful.
Sources: inline-assembly.md:593-615, inline-assembly.md:854-861, inline-assembly.md:878-890

## rr-13
Answer: For a macro, yes. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope; the error is E0659. For a constant used in an ordinary expression, the documents state that rule only for imports and macro invocations, so it is not an error under that rule. This is my inference, and the documents give no explicit example of the constant case. If the constant is reached through a `use` path, the same restriction applies and it is an error.
Sources: names/name-resolution.md:113-146, names/name-resolution.md:229-275

## rr-14
Answer: It does not compile. A variant without a value gets the previous discriminant plus one, which would be 256 here. It is an error to leave a discriminant unspecified when the previous one is already the maximum value for the discriminant's size.
Sources: items/enumerations.md:179-230

## rr-15
Answer: NOT DOCUMENTED. The documents mention tail calls only as the WebAssembly `tail-call` target feature and do not guarantee that recursive calls in tail position use no extra stack.
Sources: attributes/codegen.md:871-890, items/functions.md:114-131

## rr-16
Answer: Not as a whole. With `let Person { name, ref age } = person;`, `name` is moved out and `age` is borrowed. After that, using `person` as a whole, or `person.name`, is an error because of the partial move. The documents do not explicitly say whether the borrowed field can still be used on its own.
Sources: patterns.md:345-359

## rr-17
Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. Examples are `()`, `!` and `impl std::process::Termination`, for instance returning `ExitCode::SUCCESS`; `Result<T, E>` also works where `T: Termination` and `E: Debug`. It must not declare trait or lifetime bounds and must not have where clauses.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:151-153, attributes/testing.md:30-36

## rr-18
Answer: Constants should generally be preferred. Use a static only if one of these is true:
- large amounts of data are being stored;
- you need the single-address property of a static;
- you need interior mutability.

Constants are inlined wherever they are used, and two references to the same constant are not guaranteed to point to the same address.
Sources: items/static-items.md:132-138, items/constant-items.md:13-14

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the output of the future, not the enclosing function: an error propagated with `?` becomes the future's result. `break` and `continue` cannot leave an async block, so `break` inside one is an error (E0267).
Sources: expressions/block-expr.md:196-213

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in `use` examples and in a note that breaking the constraints on its keys is a logic error, not unsafe; they say nothing about iteration order.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` only stops `std` from being linked automatically and switches the prelude to `core`. It does not prevent the standard library from being linked: an `extern crate std` in your crate or in any dependency still links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without the `unsafe(...)` wrapper. From the 2024 edition on it must be written `#[unsafe(export_name = "...")]`, because the custom symbol may collide with another symbol and cause undefined behavior.
Sources: abi.md:159-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. It may only be applied to an `extern crate` declaration. rustc ignores it in other positions but warns about it, and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-94

## rr-24
Answer: No. Every closure implements `FnOnce`. A closure that does not move out of its captured variables also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. `move` closures can still implement `Fn` or `FnMut`, because these traits depend on what the closure does with captured values, not on how it captures them.
Sources: types/closure.md:632-659

## rr-25
Answer: Yes, as long as none of the enum's variants is itself marked `#[non_exhaustive]`. A `#[non_exhaustive]` enum whose variants are all ordinary can be cast. If even one variant is non-exhaustive, casting a value of an enum from another crate with `as` is an error. Within the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:8-22, attributes/type_system.md:170-203
