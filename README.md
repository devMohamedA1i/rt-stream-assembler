# rt-stream-assembler

Chunked binary/text stream frame reassembler handling out-of-order packets, duplicates, gaps, and FNV checksums. A TypeScript package for realtime sync, state machines, and presence that runs locally, with a test suite designed to pass completely offline.

## Problem

Chunked streams arrive out of order with holes. This assembler buffers by sequence, verifies checksums, and only reveals contiguous data.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { StreamAssembler } from 'rt-stream-assembler';

const assembler = new StreamAssembler();
assembler.add({ seq: 0, data: 'hello ' });
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Packets carry seq + optional final flag + optional FNV-1a checksum. `assemble()` returns the full payload only when complete; `drainContiguous()` streams the longest available prefix for incremental rendering.

## Usage

```ts
import { assemblePackets } from 'rt-stream-assembler';

console.log(assemblePackets(packets));
```

## License

Apache-2.0. See [LICENSE](LICENSE).
