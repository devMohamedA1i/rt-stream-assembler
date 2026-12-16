import { describe, expect, it } from 'vitest';
import { ChecksumError, StreamAssembler, assemblePackets, fnv1a } from '../src/streamAssembler';

describe('stream assembler', () => {
  it('reassembles out-of-order packets', () => {
    const assembler = new StreamAssembler();
    assembler.add({ seq: 2, data: 'world', final: true });
    expect(assembler.isComplete()).toBe(false);
    expect(assembler.missing()).toEqual([0, 1]);
    assembler.add({ seq: 0, data: 'hello ' });
    assembler.add({ seq: 1, data: 'brave ' });
    expect(assembler.assemble()).toBe('hello brave world');
    expect(assemblePackets([
      { seq: 1, data: 'b', final: true },
      { seq: 0, data: 'a' },
    ])).toBe('ab');
  });

  it('verifies checksums and drains contiguous prefixes', () => {
    const assembler = new StreamAssembler();
    assembler.add({ seq: 1, data: 'b' });
    expect(assembler.drainContiguous()).toBe('');
    assembler.add({ seq: 0, data: 'a', checksum: fnv1a('a') });
    expect(assembler.drainContiguous()).toBe('ab');
    expect(() => assembler.add({ seq: 5, data: 'x', checksum: 'deadbeef' }))
      .toThrow(ChecksumError);
  });
});
