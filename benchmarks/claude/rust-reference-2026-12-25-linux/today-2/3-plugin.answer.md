## rr-01
Answer: No, not by the attribute. For `rustc`, the default `-C opt-level=0` turns off LLVM optimizations for the whole crate, and `optimize(speed)` (or `optimize(size)`) does not turn them back on for the attributed function. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:288-291

## rr-02
Answer: Write `extern "efiapi"`, the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: `Send` is an auto trait. A closure implements an auto trait only if the types of all its captures do. A closure that captures a `T` by shared reference and a `U` by value implements the auto traits that both `&T` and `U` implement. So `&T` must be `Send`, and the standard library gives that only when `T` is `Sync`. Also, `U` must be `Send`.
Sources: special-types-and-traits.md:158-159, 173-177

## rr-04
Answer: NOT DOCUMENTED. The documents only mention `std::thread::spawn` in passing (panic recovery, and `move` closures used to spawn threads); they say nothing about the default thread stack size or how to change it.
Sources: panic.md:115-118; types/closure.md:818-819; inline-assembly.md:1441-1446

## rr-05
Answer: No. When `self` is the last segment of a path, the segment before it must resolve to a module, an enumeration or a trait. `type Ty = m::E::self;` works for an enum, but `S::self` for a struct is an error (E0223). The same rule applies to `self` in `use` declarations.
Sources: paths.md:233-262; items/use-declarations.md:212-222

## rr-06
Answer: The follow-set rules apply to every possible number of expansions. If the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the repetition's contents. A separator, if any, must be able to follow the contents, and with `*` or `+` the contents must be able to follow themselves. What may follow each fragment depends on its kind: `expr` and `stmt` allow only `=>`, `,` or `;`, while `pat`, `path`, `ty` and `vis` each have their own lists.
Sources: macros-by-example.md:684-723

## rr-07
Answer: No. A negative literal emitted from a proc macro is converted into two tokens, the `-` and the literal. When needed to keep parsing priority, they may be wrapped in a group with implicit delimiters (`Delimiter::None`). In `macro_rules` token trees, negation is never part of a literal token either; it is a separate operator token.
Sources: procedural-macros.md:336-345, 370-374

## rr-08
Answer: A `loop` with `break` expressions diverges, so it can have type `!`, only if all its `break` operands diverge (for example `break panic!()` or `break loop {}`). If any `break` operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands, such as `i32`, and returning it as `!` fails with E0308.
Sources: expressions/loop-expr.md:401-447

## rr-09
Answer: No. `use` paths cannot import associated items, generic parameters, local variables, paths with `Self`, or tool attributes. Enum variants can be imported, but not through a type alias.
Sources: items/use-declarations.md:103-104, 458-470

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a release every six weeks and that a Reference for older versions sits at a versioned URL; they do not explain how to declare a crate's minimum supported Rust version.
Sources: introduction.md:10-16; macros-by-example.md:680-683

## rr-11
Answer: C string literals are accepted only in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as two tokens, `c` and `"hello"`. A C string has no defined encoding, but the literal may contain Unicode characters above U+007F. These are replaced with the bytes of their UTF-8 encoding, so `é` becomes its UTF-8 bytes. The documents' example is `c"æ"`, which equals `c"\xC3\xA6"`.
Sources: tokens.md:381-396

## rr-12
Answer: On Thumb1, the `reg` class covers `r0` to `r7` (constraint code `r`). Some of these can't be used as input or output operands:
- `r7`: on ARM the frame pointer is `r7` or `r11`, depending on the target, and the frame pointer can't be an operand.
- `r6`: LLVM uses it internally as the base pointer.

Sources: inline-assembly.md:614-615, 850-859

## rr-13
Answer:
- **Macro:** yes, it is an error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope (E0659, `ambig!(); // ERROR: ambig is ambiguous`).
- **Constant:** no. These ambiguity errors only apply to expansion-time resolution. A constant used in an expression is resolved later, during primary resolution, where several candidates are not an error. The example resolves `AMBIG` to the inner glob's value. An error can still occur if the import paths themselves are ambiguous.

Sources: names/name-resolution.md:227-326

## rr-14
Answer: It is a compile error. A variant with no discriminant may not follow a variant whose discriminant is already the maximum for the discriminant's size. With `#[repr(u8)]`, the next value would be 256, which overflows the enum.
Sources: items/enumerations.md:215-231

## rr-15
Answer: NOT DOCUMENTED. The documents only mention tail calls as the WebAssembly `tail-call` target feature and say nothing about a guarantee for recursive calls in tail position.
Sources: attributes/codegen.md:871-890; inline-assembly.md:1351-1353

## rr-16
Answer: No, unless the moved field's type is `Copy`. You can mix move bindings and `ref` bindings in one pattern, but that partially moves the object, and it can't be used afterwards. This applies only if the type cannot be copied.
Sources: patterns.md:342-343

## rr-17
Answer: `main` must take no arguments, and its return type must implement the `Termination` trait. It may not declare trait or lifetime bounds and may not have `where` clauses.
Sources: crates-and-source-files.md:56-64; special-types-and-traits.md:153

## rr-18
Answer: In general, prefer a constant. Use a static only when one of these is true:
- Large amounts of data are being stored.
- You need the single-address property of statics.
- You need interior mutability.

Constants are inlined wherever they are used, and references to them are not guaranteed to point to the same address.
Sources: items/static-items.md:131-138; items/constant-items.md:10-14

## rr-19
Answer: No to both. An async block acts like a function boundary. A `?` (or `return`) inside it affects the future's output, so the error becomes the result of the future, not of the enclosing function. `break` and `continue` cannot branch out of an async block, so `break` inside `async move {}` in a loop is error E0267. Loop label scopes also do not extend into async blocks.
Sources: expressions/block-expr.md:198-213; names/scopes.md:223-224

## rr-20
Answer: NOT DOCUMENTED. `HashMap` appears only in `use` declaration examples; the documents say nothing about its iteration order.
Sources: items/use-declarations.md:41-62, 165-171

## rr-21
Answer: No. `no_std` does not prevent the standard library from being linked. Writing `extern crate std` in the crate, or in one of its dependencies, still links `std` into the program. `no_std` switches the standard library prelude to the `core` prelude.
Sources: names/preludes.md:92-96, 107-108

## rr-22
Answer: No. `export_name` is an unsafe attribute because a custom symbol name may collide with another symbol and cause undefined behavior. Before the 2024 edition, though, it may be used without the `unsafe(...)` qualification, so a 2021-edition crate can write it plainly. The documented form is `#[unsafe(export_name = "...")]`.
Sources: abi.md:159-184

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration, e.g. `#[no_link] extern crate other_crate;`. This keeps the crate from being linked, which helps when you only need its macros. It may only be applied to an `extern crate` declaration. `rustc` ignores it in other positions but warns about it, and that may become an error in the future. Only the first `no_link` on a declaration has effect.
Sources: items/extern-crates.md:64-93

## rr-24
Answer: No. Every closure implements `FnOnce`. A closure that doesn't move out of its captured variables also implements `FnMut`, and one that neither mutates nor moves out of them also implements `Fn`. `move` closures may still implement `Fn` or `FnMut`, because the traits depend on what the closure does with the captured values, not how it captures them.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is also marked `#[non_exhaustive]`; such an enum can be cast with `as`. If even one variant is non-exhaustive, casting an enum defined in another crate is an error (e.g. `EnumWithNonExhaustiveVariants::First as u8`).
Sources: attributes/type_system.md:170-199