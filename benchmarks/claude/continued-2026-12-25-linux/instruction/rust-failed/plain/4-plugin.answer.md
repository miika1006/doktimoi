## rr-01
Answer: No. `#[optimize(speed)]` is only a hint, and the compiler may ignore it. For `rustc`, `-C opt-level=0` is the default and turns off LLVM optimizations for the whole crate. `optimize(speed)` and `optimize(size)` do not turn them back on for the function you put the attribute on. `rustc` still applies its own optimizations to that function, except inlining.
Sources: attributes/codegen.md:271-297, attributes/codegen.md:356-361

## rr-02
Answer: Write `extern "efiapi"`, the ABI for UEFI functions. It is only available on x86 and ARM targets, both 32-bit and 64-bit.
Sources: items/external-blocks.md:446-448

## rr-03
Answer: A closure implements an auto trait such as `Send` only if the types of all its captures implement it. If it captures `T` by shared reference and `U` by value, it is `Send` only when both `&T` and `U` are `Send`. Since `&T` is `Send` only when `T: Sync`, this means `T` must be `Sync` and `U` must be `Send`. The closure chapter states the same rule: values captured by shared (non-unique immutable) reference must be `Sync`, and values captured by move or copy must be `Send`.
Sources: special-types-and-traits.md:173-177, types/closure.md:733-735

## rr-04
Answer: NOT DOCUMENTED. The documents never give a default thread stack size or explain how to change it; they only mention stack rules for inline assembly (for example, avoiding stack overflow).
Sources: inline-assembly.md:1351-1355, items/static-items.md:4-42

## rr-05
Answer: No. In a path, `self` may follow a module, an enumeration or a trait (for example `type Ty = m::E::self;`). A struct cannot come before `self`, so `type Ty = S::self;` is error E0223. In `use` brace syntax, the path before `self` must likewise be a module, enum or trait.
Sources: paths.md:244-262, items/use-declarations.md:221-242

## rr-06
Answer: The follow-set rules apply to every possible number of expansions, counting separators. The token after the repetition must be able to follow the contents of the repetition. Because the repetition can match zero times (`*` or `?`), that token must also be able to follow whatever comes before the repetition. Also:
- The contents must be able to follow whatever comes before.
- If there is a separator, it must be able to follow the contents.
- With `*` or `+`, the contents must be able to follow themselves.

Each fragment specifier has its own allowed followers (for example, `pat` may only be followed by `=>`, `,`, `=`, `if` or `in`).
Sources: macros-by-example.md:700-722

## rr-07
Answer: Not necessarily. Inside procedural macros, a negative integer or float literal such as `-1` counts as one literal token. When a proc macro emits it, though, a negative literal is converted into two tokens: the `-` and the literal. These may be wrapped in a group with invisible delimiters (`Delimiter::None`) when that is needed to keep parsing priorities. In `macro_rules` tokens, the negation is never part of the literal.
Sources: procedural-macros.md:338-375

## rr-08
Answer: Only when every `break` operand diverges, as in `break loop {}` or `break panic!()`. Then the `loop` itself diverges and can have type `!`. If even one break operand does not diverge, the loop does not diverge. Its type is then the least upper bound of the break operands (for example `i32`), and returning it where `!` is expected is an error. A `loop` with no `break` at all always diverges and has type `!`.
Sources: expressions/loop-expr.md:401-447, expressions/loop-expr.md:33-49

## rr-09
Answer: No. `use` paths may bind enum variants, but they cannot import associated items, which include a trait's associated constants. They also cannot import generic parameters, local variables, paths with `Self`, or tool attributes.
Sources: items/use-declarations.md:91-104

## rr-10
Answer: NOT DOCUMENTED. The documents only say that Rust has a new release every six weeks and that older versions of the Reference are available at versioned URLs; they never say how to declare a crate's minimum supported Rust version.
Sources: introduction.md:10-16

## rr-11
Answer: C string literals are only accepted in the 2021 edition or later. In earlier editions, `c"hello"` is lexed as the identifier `c` followed by the string `"hello"`. A C string literal may contain Unicode characters above U+007F. Each such character is replaced with the bytes of its UTF-8 encoding, so `é` becomes the bytes `0xC3 0xA9`. (That byte value is my inference; the documents show the same thing for `æ`, which becomes `\xC3\xA6`.)
Sources: tokens.md:381-396, expressions/literal-expr.md:320-324

## rr-12
Answer: On ARM Thumb1, the `reg` class covers `r0`–`r7` (LLVM constraint `r`). On ARM, the frame pointer cannot be an input or output operand, and depending on the target it is `r7` or `r11`. So `r7` may be unusable. ARM also excludes `r6`, which LLVM uses internally as a base pointer, as well as `r9` (OS-reserved on some targets) and `pc`.
Sources: inline-assembly.md:614-615, inline-assembly.md:850-868

## rr-13
Answer:
- **Macro:** yes, it is an error. Names in imports and macro invocations may not be resolved through a glob import when another candidate exists in an outer scope. Invoking the macro gives E0659 ("ambiguous").
- **Constant:** no error. These ambiguity errors only apply at expansion time. A constant is resolved later, during primary resolution, where the closest candidate wins. In the documented example, the inner glob import is used (`AMBIG == 1`).
Sources: names/name-resolution.md:229-230, names/name-resolution.md:284-325

## rr-14
Answer: It does not compile. A variant without a value gets the previous discriminant plus one, which would be 256. It is an error to leave a discriminant unspecified when the previous one is already the maximum value for the discriminant's size.
Sources: items/enumerations.md:179-183, items/enumerations.md:214-230

## rr-15
Answer: NOT DOCUMENTED. The documents make no promise that recursive calls in tail position avoid using more stack; "tail-call" appears only as a WebAssembly target feature.
Sources: attributes/codegen.md:890, inline-assembly.md:1351-1355

## rr-16
Answer: No, unless the type can be copied. You can mix move bindings and `ref` bindings in one pattern, but that partially moves the value. After a partial move, neither the struct as a whole nor the moved field can be used. In the example, using `person` or `person.name` after `let Person { name, ref age } = person;` is an error.
Sources: patterns.md:342-359

## rr-17
Answer: The return type of `main` must implement the `Termination` trait. The documented examples are `()`, `!` and `impl std::process::Termination`. `main` must take no arguments and must not declare any trait or lifetime bounds or `where` clauses, so generic bounds are not allowed.
Sources: crates-and-source-files.md:54-74, special-types-and-traits.md:153

## rr-18
Answer: Constants should generally be preferred. Use a static only when:
- large amounts of data are being stored,
- the single-address property of statics is required, or
- interior mutability is required.
Sources: items/static-items.md:132-138

## rr-19
Answer: No. An async block acts like a function boundary:
- **`?`:** an error propagated with `?` (or a `return`) becomes the output of the future, not of the enclosing function.
- **`break`/`continue`:** these cannot branch out of an async block. A `break` inside one is error E0267.
Sources: expressions/block-expr.md:198-215

## rr-20
Answer: NOT DOCUMENTED. The documents mention `HashMap` only in a `use` example and as a structure whose key constraints must not be violated; they say nothing about the order of iteration.
Sources: items/use-declarations.md:41-62, behavior-not-considered-unsafe.md:28

## rr-21
Answer: No. `no_std` stops `std` from being linked automatically and makes the prelude come from `core` instead of `std`. It does not prevent the standard library from being linked. An `extern crate std` in the crate or in any dependency is still valid, and it links `std` into the program.
Sources: names/preludes.md:78-96

## rr-22
Answer: No. `export_name` is an unsafe attribute, written `#[unsafe(export_name = "...")]`, because a custom symbol name may collide with another symbol. Before the 2024 edition, it may be used without the `unsafe` qualification, so in 2021 it is optional.
Sources: abi.md:161-183

## rr-23
Answer: Put `#[no_link]` on the `extern crate` declaration (for example `#[no_link] extern crate other_crate;`). That prevents the crate from being linked, which is useful when you only need its macros. It may only be applied to an `extern crate` declaration. `rustc` ignores it anywhere else but warns about it, and this may become an error in the future.
Sources: items/extern-crates.md:64-91

## rr-24
Answer: No. Every closure implements `FnOnce`, but which call traits it implements depends on what it does with the captured values, not on how it captures them. A `move` closure still implements `FnMut` if it does not move out of its captures, and `Fn` if it also does not mutate them.
Sources: types/closure.md:634-645

## rr-25
Answer: Yes, as long as none of its variants is itself marked `#[non_exhaustive]`. If the enum from the other crate has even one non-exhaustive variant, casting with `as` is an error.
Sources: attributes/type_system.md:171-200
