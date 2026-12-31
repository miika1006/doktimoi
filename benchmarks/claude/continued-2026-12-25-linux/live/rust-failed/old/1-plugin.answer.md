## rr-01
Answer: No, not by LLVM. With rustc, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate, and `optimize(speed)` does not turn them back on for the function it is attached to. rustc still applies its own optimizations to that function, except inlining. In every form the attribute is only a hint, and the compiler may ignore it.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"` (in an extern block the form is `unsafe extern "efiapi"`). This is the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:324-336, items/external-blocks.md:446-448

## rr-03
Answer: The closure is `Send` only if both `&T` (the value held by shared reference) and `U` (the value held by move) are `Send`. Since `&T` is `Send` only when `T` is `Sync`, this means `T: Sync` and `U: Send`. Put generally: every value captured by non-unique shared reference must be `Sync`, and every value captured by unique immutable or mutable reference, by copy or by move must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:718-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only in connection with panic recovery and say nothing about thread stack sizes.
Sources: panic.md:115-118, types/closure.md:816-819

## rr-05
Answer: No. Only modules, enumerations and traits can be the parent of `self` in a path, so `S::self` for a struct is an error (E0223: "Structs cannot be parents of `self`"). `m::E::self` for an enum is fine. Extra rules apply to `self` in `use` declarations: inside braces, the preceding path must resolve to a module, enum or trait.
Sources: paths.md:244-262, items/use-declarations.md:221-222

## rr-06
Answer: The follow-set rules must hold for every possible number of repetitions. Because this repetition can match zero times (`*` or `?`), whatever comes after it must be able to follow whatever comes before it. In addition:
- Whatever comes after must be able to follow the contents of the repetition.
- The contents must be able to follow whatever comes before.
- If there is a separator, it must be able to follow the contents.
- With `*` or `+`, the contents must be able to follow themselves.
Sources: macros-by-example.md:684-690, macros-by-example.md:716-724

## rr-07
Answer: It depends on what receives it. Inside procedural macros, negation is allowed as part of integer and float literals, so -1 can be one literal token there. When a proc macro emits a negative literal, though, it is converted into two tokens: `-` and the literal. These may be wrapped in a group with implicit delimiters (`Delimiter::None`) when needed to keep parsing priority. In `macro_rules`, negation is never part of a literal token; `-` is always a separate operator token.
Sources: procedural-macros.md:339-356, procedural-macros.md:370-374

## rr-08
Answer: Only when every `break` operand diverges, for example `break loop {}` or `break panic!()`. In that case the whole loop diverges. If even one `break` operand does not diverge, the loop does not diverge, and its type is the least upper bound of the break operands. For example, `break 123i32` makes the type `i32`, and that fails where `!` is expected (E0308). A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:384-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` cannot import associated items (nor generic parameters, local variables, paths with `Self`, or tool attributes). Enum variants can be imported. The document's own example shows this: `use m::E::C;` for an associated constant fails with E0432 (unresolved import). Access it through a path in an expression instead, such as `m::E::C`, which is resolved during type-relative resolution.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:73-112

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and where to find the Reference for older versions; they say nothing about declaring a crate's minimum supported Rust version.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions, `c""` is lexed as two tokens, `c` and `""`, so the colleague's crate is most likely on an older edition (that last step is my inference). A C string has no defined encoding, but it may contain Unicode characters above U+007F. Such a character, like é, is replaced by the bytes of its UTF-8 encoding. For example, `c"æ"`, `c"\u{00E6}"` and `c"\xC3\xA6"` are equivalent.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0`–`r7` (LLVM constraint code `r`). On ARM the frame pointer is either `r7` or `r11`, depending on the target, and it cannot be used as an input or output. So on a target where the frame pointer is `r7`, you cannot name `r7` as an operand. Two further notes:
- `r6` is used internally by LLVM as a base pointer, so it is also unsupported as an operand.
- In some cases LLVM may still allocate reserved registers for `reg` operands.
Sources: inline-assembly.md:593-615, inline-assembly.md:850-890

## rr-13
Answer:
- **Macro: yes, it is an error.** Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope, so `ambig!()` gives E0659 "ambiguous".
- **Constant used in an expression: no error.** These ambiguity errors only apply at expansion time. In later stages, several candidates are not an error, and the closest one wins. In the documented example, `AMBIG` resolves to the glob-imported inner value (1).

The exception: using the name as a path inside an import, such as `use ambig::Name;`, is still an error.
Sources: names/name-resolution.md:229-235, names/name-resolution.md:284-325

## rr-14
Answer: It is a compile error. A variant without a value gets the previous discriminant plus one, which here would be 256, and that does not fit in `u8`. The rule is that a variant may not have an unspecified discriminant when the previous discriminant is already the maximum value for the discriminant's size.
Sources: items/enumerations.md:180-230

## rr-15
Answer: NOT DOCUMENTED. The documents do not address tail calls or recursion stack use; they only mention a WebAssembly `tail-call` target feature and stack rules for inline assembly.
Sources: attributes/codegen.md:871-890, inline-assembly.md:1351-1355

## rr-16
Answer: No, not if the moved field's type cannot be copied. Mixing move bindings and `ref` bindings in one pattern causes a partial move, and the object cannot be used afterwards. In the documented example, `let Person { name, ref age } = person;` moves `name`, and then using `person` as a whole or `person.name` is an error. This applies only to types that are not `Copy`.
Sources: patterns.md:339-357

## rr-17
Answer: `main`'s return type must implement the `Termination` trait. Examples are `()`, `!`, and `impl Termination` such as `ExitCode`. It may not take generic bounds: `main` must take no arguments, must not declare any trait or lifetime bounds, and must not have a `where` clause.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:151-153

## rr-18
Answer: In general, prefer constants. Use a static only when one of these holds:
- Large amounts of data are being stored.
- You need the single-address property of statics.
- You need interior mutability.

Background: constants are effectively inlined wherever they are used, and references to them need not point to the same address.
Sources: items/static-items.md:132-138, items/constant-items.md:11-14

## rr-19
Answer: No. An async block acts as a function boundary, much like a closure. `?` (and `return`) affect the output of the future, not the enclosing function: a propagated error becomes the result of the future. `break` and `continue` cannot leave an async block, so `break` inside `async move { }` within a `loop` is a compile error (E0267).
Sources: expressions/block-expr.md:196-213

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in examples and in the note that changing keys while they are in the map violates its constraints, which is a logic error and not unsafe; nothing is said about iteration order.
Sources: items/use-declarations.md:41-60, behavior-not-considered-unsafe.md:28-30

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to the `core` prelude. It does not prevent the standard library from being linked. Writing `extern crate std` is still valid, in your crate or in any of its dependencies, and that links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. The attribute is unsafe because a custom symbol name can collide with another symbol and cause undefined behavior. Even so, before the 2024 edition you may use `export_name` without the `unsafe` qualification, which includes 2021.
Sources: abi.md:172-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, for example `#[no_link] extern crate other_crate;`. This prevents linking the crate and is useful when you only need its macros. The attribute may only be applied to an `extern crate` declaration. rustc ignores it anywhere else but warns (lints) about it, and this may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-94

## rr-24
Answer: No. Every closure implements `FnOnce`. A closure that does not move out of its captures also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. A `move` closure can still be `Fn` or `FnMut`, because the traits depend on what the closure does with captured values, not on how it captures them.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as the enum has no non-exhaustive variants. `#[non_exhaustive]` on the enum itself does not stop an `as` cast. If even one variant is marked `#[non_exhaustive]`, casting it with `as` is an error when the enum is defined in another crate. Within the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:8-22, attributes/type_system.md:172-203
