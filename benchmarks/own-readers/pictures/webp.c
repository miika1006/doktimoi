/* WebP through the decoder of libwebp, which build-wasm.mjs fetches. Memory only grows: the caller makes a new instance for each picture. */
#include <stdlib.h>
#include <string.h>
#include "src/webp/decode.h"
extern unsigned char __heap_base;
static size_t top;
int width, height;
void *malloc(size_t n) {
  if (!top) top = (size_t)&__heap_base;
  size_t at = (top + 15) & ~(size_t)15, size = __builtin_wasm_memory_size(0) << 16;
  if (n > 0x70000000 || at + n < at) return 0;
  if (at + n > size && __builtin_wasm_memory_grow(0, ((at + n - size) >> 16) + 1) == (size_t)-1) return 0;
  top = at + n;
  return (void *)at;
}
void *memset(void *d, int c, size_t n) { __builtin_memset(d, c, n); return d; }
void *memcpy(void *d, const void *s, size_t n) { __builtin_memcpy(d, s, n); return d; }
void *memmove(void *d, const void *s, size_t n) { __builtin_memmove(d, s, n); return d; }
int memcmp(const void *a, const void *b, size_t n) { const unsigned char *x = a, *y = b; for (; n--; x++, y++) if (*x != *y) return *x - *y; return 0; }
void *calloc(size_t n, size_t s) { void *p = malloc(n * s); return p ? memset(p, 0, n * s) : 0; }
void free(void *p) {}
int abs(int x) { return x < 0 ? -x : x; }
void abort(void) { __builtin_trap(); }
__attribute__((export_name("input"))) void *input(size_t n) { return malloc(n); }
__attribute__((export_name("decode"))) void *decode(const unsigned char *p, size_t n) { return WebPDecodeRGBA(p, n, &width, &height); }
__attribute__((export_name("w"))) int w(void) { return width; }
__attribute__((export_name("h"))) int h(void) { return height; }
