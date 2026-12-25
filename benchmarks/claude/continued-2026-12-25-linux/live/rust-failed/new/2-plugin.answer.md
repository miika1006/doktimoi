## rr-01
Answer: Not with rustc's default setting. The `optimize` attribute is only a hint, and the compiler may ignore it. In `rustc`, `-C opt-level=0` (the default) turns off LLVM optimizations for the whole crate, and `#[optimize(speed)]` or `#[optimize(size)]` does not turn them back on for the marked function. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"` (listed as `unsafe extern "efiapi"`), which is the ABI used for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:447-448

## rr-03
Answer: The closure is `Send` only if every capture's type is. Here that means both `&T` (the value held by shared reference) and `U` (the value held by value) must be `Send`. `&T` is `Send` only when `T` is `Sync`. So the value captured by shared reference must be `Sync`, and the value moved in must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents mention `std::thread::spawn` only for panic recovery and `move` closures; they say nothing about thread stack sizes.
Sources: panic.md:115-118, types/closure.md:818-819

## rr-05
Answer: No. Only modules, enumerations and traits can come before a trailing `self`. `type Ty = S::self;` with a struct `S` is an error (E0223), while `m::E::self` works for an enum.
Sources: paths.md:244-262, items/use-declarations.md:221-222

## rr-06
Answer: The rules must hold for every possible number of expansions. Because the repetition can match zero times (`*` or `?`), the token after it must be able to follow whatever comes before the repetition. It must also be able to follow the contents of the repetition. In addition, the contents must be able to follow what comes before. If there is a separator, it must be able to follow the contents. With `*` or `+`, the contents must also be able to follow themselves.
Sources: macros-by-example.md:716-722

## rr-07
Answer: No. Inside a procedural macro, a negative integer or float literal like `-1` can be one literal token. When the macro emits it, though, it is converted into two tokens: `-` and the literal. These may be wrapped in a group with invisible delimiters when that is needed to keep parsing priority. In `macro_rules` token trees, negation is never part of a literal.
Sources: procedural-macros.md:334-375

## rr-08
Answer: A `loop` with `break` expressions diverges only when every `break` operand diverges, for example `break panic!()` or `break loop {}`. If even one operand does not diverge (such as `break 123i32`), the loop does not diverge. Its type is then the least upper bound of the operands, so it is not `!`. A loop with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths cannot import associated items, which include associated constants. Generic parameters, local variables and paths with `Self` are also excluded. Enum variants are allowed. For example, `use m::E::C;` for an associated constant `C` gives an "unresolved import" error.
Sources: items/use-declarations.md:91-104, names/name-resolution.md:98-111

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust releases a new version every six weeks and that older versions of the Reference are online; they do not cover declaring a minimum supported version.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition and later. In earlier editions, `c"hello"` is read as the identifier `c` followed by the string `"hello"`. A character above U+007F, such as `é`, is replaced with the bytes of its UTF-8 encoding. For example, `c"æ"` is the same as `c"\xC3\xA6"`.
Sources: tokens.md:381-396

## rr-12
Answer: On ARM (Thumb1), the `reg` class gives `r0` to `r7`. You cannot name `r7` as an operand on targets where it is the frame pointer: on ARM the frame pointer is `r7` or `r11` depending on the target, and it cannot be an input or output. `r6` is also blocked, because LLVM uses it internally as a base pointer.
Sources: inline-assembly.md:614-615, inline-assembly.md:854-876

## rr-13
Answer: For the macro, yes, it is an error. Names in imports and macro invocations cannot be resolved through a glob import when another candidate exists in an outer scope (E0659). For the constant, the documents imply no error, though this is my inference. That restriction only covers imports and macro invocations. Otherwise the general rule applies: names imported by `use` in an outer scope are shadowed by same-namespace candidates from an inner scope, so the inner glob's constant would be used.
Sources: names/name-resolution.md:229-284, names/name-resolution.md:112-113

## rr-14
Answer: It does not compile. A variant without a value takes the previous value plus one, which would be 256. That overflows the `u8` discriminant, so it is a compile error.
Sources: items/enumerations.md:217-230

## rr-15
Answer: NOT DOCUMENTED. The only related items are the WebAssembly `tail-call` target feature and inline-assembly stack rules; the documents promise nothing about tail calls using no extra stack.
Sources: attributes/codegen.md:890, inline-assembly.md:1351-1355

## rr-16
Answer: Not as a whole. Mixing move bindings and `ref` bindings partly moves the struct, and it cannot be used afterwards. In the example `let Person { name, ref age } = person;`, using `person` or `person.name` is an error. This only applies when the moved field's type is not `Copy`.
Sources: patterns.md:342-359

## rr-17
Answer: `main` must take no arguments and its return type must implement `Termination`. Standard-library examples are `()`, `!`, `Infallible`, `ExitCode`, and `Result<T, E>` where `T: Termination` and `E: Debug`; `impl Termination` also works. It must not declare trait or lifetime bounds and must not have a where clause. It may be an import.
Sources: crates-and-source-files.md:56-100

## rr-18
Answer: Constants should generally be preferred. Use a static when you store large amounts of data, need the single-address property of statics, or need interior mutability.
Sources: items/static-items.md:132-139

## rr-19
Answer: No. An async block acts like a function boundary. `?` and `return` affect the future's output, not the enclosing function: an error passed up by `?` becomes the future's result. `break` and `continue` cannot leave an async block, so `break` inside it is an error (E0267).
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents only say that `HashMap` has rules about changing keys while they are in the map, and that breaking them gives unpredictable but not undefined behavior; iteration order is not covered.
Sources: behavior-not-considered-unsafe.md:26-28

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and switches the prelude to `core`, but it does not prevent linking. If the crate or any dependency writes `extern crate std`, `std` is linked into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. Before the 2024 edition, `export_name` may be used without `unsafe`. From 2024 on it must be written `#[unsafe(export_name = "...")]`, because a custom symbol name can clash with another symbol and cause undefined behavior.
Sources: abi.md:161-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration to keep the crate from being linked, for example when you only need its macros. It may only be applied to an `extern crate` declaration. In any other position `rustc` ignores it and warns, and this may become an error later. Only the first `no_link` on a declaration has any effect.
Sources: items/extern-crates.md:66-93

## rr-24
Answer: No. Every closure implements `FnOnce`, and `move` closures can still implement `Fn` or `FnMut`. Which traits a closure has depends on what it does with the captured values, not on how it captures them. If it does not move out of captures it is `FnMut`, and if it also does not mutate them it is `Fn`.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is itself marked `#[non_exhaustive]`. If even one variant is non-exhaustive, an `as` cast on the enum from another crate is an error. Inside the defining crate, `non_exhaustive` has no effect.
Sources: attributes/type_system.md:170-200, attributes/type_system.md:21-22
