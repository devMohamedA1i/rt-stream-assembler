export interface StreamPacket {
  seq: number;
  data: string | Uint8Array;
  checksum?: string;
  final?: boolean;
}

export class ChecksumError extends Error {}

export function fnv1a(text: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, '0');
}

function packetText(packet: StreamPacket): string {
  return typeof packet.data === 'string'
    ? packet.data
    : new TextDecoder().decode(packet.data);
}

export class StreamAssembler {
  private parts = new Map<number, StreamPacket>();
  private nextExpected = 0;
  private total: number | null = null;

  add(packet: StreamPacket): boolean {
    if (packet.checksum !== undefined) {
      if (fnv1a(packetText(packet)) !== packet.checksum) {
        throw new ChecksumError(`checksum mismatch at seq ${packet.seq}`);
      }
    }
    if (packet.final) this.total = packet.seq + 1;
    const existing = this.parts.get(packet.seq);
    if (existing) return packetText(existing) === packetText(packet);
    this.parts.set(packet.seq, packet);
    return true;
  }

  has(seq: number): boolean {
    return this.parts.has(seq);
  }

  missing(): number[] {
    const top = this.total ?? (this.parts.size ? Math.max(...this.parts.keys()) + 1 : 0);
    const out: number[] = [];
    for (let i = 0; i < top; i++) if (!this.parts.has(i)) out.push(i);
    return out;
  }

  isComplete(): boolean {
    return this.total !== null && this.missing().length === 0;
  }

  assemble(): string | null {
    if (!this.isComplete()) return null;
    let out = '';
    for (let i = 0; i < (this.total as number); i++) {
      out += packetText(this.parts.get(i)!);
    }
    return out;
  }

  drainContiguous(): string {
    let out = '';
    while (this.parts.has(this.nextExpected)) {
      out += packetText(this.parts.get(this.nextExpected)!);
      this.parts.delete(this.nextExpected);
      this.nextExpected += 1;
    }
    return out;
  }

  buffered(): number {
    return this.parts.size;
  }
}

export function assemblePackets(packets: StreamPacket[]): string | null {
  const assembler = new StreamAssembler();
  for (const packet of packets) assembler.add(packet);
  return assembler.assemble();
}
