/**
 * @packageDocumentation
 * @ignore
 */

import WSSchema from './WSSchema';
import { HW, WSCommandAbstract } from './WSCommandAbstract';
import { StrictEventEmitter } from 'strict-event-emitter';

export type WSCommandConstructor = new () => WSCommandAbstract;

interface Payload {
  /**
   * module number
   */
  module: number;

  /**
   * function index number
   */
  func: number;

  /**
   * payload for wscommand
   */
  payload: Uint8Array;

  /**
   * raw data
   */
  raw: Uint8Array;
}

interface PayloadChunk extends Payload {
  /**
   * left binary array
   */
  next: Uint8Array;
}

interface WSCommandManagerEventsMap {
  binaryGenerated: (
    module: number,
    func: number,
    binary: Uint8Array | null
  ) => void;
}

export class WSCommandManager<C extends Record<string, WSCommandAbstract>> {
  private moduleNo2Name: Record<number, string> = {};
  private commandClasses: { [K in keyof C]: new () => C[K] };
  private commands!: { [K in keyof C]: C[K] };
  public events = new StrictEventEmitter<WSCommandManagerEventsMap>();

  static get schema(): any {
    return WSSchema;
  }

  constructor(commandClasses: { [K in keyof C]: new () => C[K] }) {
    this.commandClasses = commandClasses;
    this.commands = {} as { [K in keyof C]: C[K] };
    this.createCommandInstances();
  }

  private createCommandInstances() {
    for (const name in this.commandClasses) {
      if (!Object.prototype.hasOwnProperty.call(this.commandClasses, name)) {
        continue;
      }
      const key = name as keyof C;
      const classObj = this.commandClasses[key];
      const instance = new classObj();
      this.commands[key] = instance;
      this.moduleNo2Name[instance.module] = name;
      instance.parsed = (module, func, payload) => {
        this.events.emit('binaryGenerated', module, func, payload);
      };
    }
  }

  public getCommandInstance<Name extends Extract<keyof C, string>>(
    name: Name
  ): C[Name];
  public getCommandInstance(name: string) {
    return this.commands[name as keyof C];
  }

  public getCommandInstanceByModule(module: number) {
    return this.commands[this.moduleNo2Name[module]];
  }

  public framed(
    module: number,
    func: number,
    payload: Uint8Array | null
  ): Uint8Array {
    let payload_length = 0;
    if (payload) {
      payload_length = payload.length;
    }
    let length_type: 0 | 1 | 2;
    if (payload_length <= 0x3f) {
      length_type = 0;
    } else if (payload_length <= 0x3fff) {
      length_type = 1;
    } else if (payload_length <= 0x3fffffff) {
      length_type = 2;
    } else {
      throw new Error('too big payload');
    }
    let length_extra_bytse = length_type === 0 ? 0 : length_type === 1 ? 1 : 3;
    const header_length = 3 + length_extra_bytse;
    const result = new Uint8Array(header_length + payload_length);
    let index = 0;
    result[index++] = module & 0x7f;
    result[index++] = func;
    result[index++] =
      (length_type << 6) | (payload_length >> (length_extra_bytse * 8));
    while (length_extra_bytse > 0) {
      length_extra_bytse--;
      result[index++] = payload_length >> (length_extra_bytse * 8);
    }
    if (payload_length === 0 || !payload) {
      return result;
    } else {
      result.set(payload, header_length);
      return result;
    }
  }

  /**
   * Dequeue a next wscommands from binary array.
   *
   * @param buf binary array received from obniz cloud.
   * @returns chunk
   */
  public dequeueOne(buf: Uint8Array): PayloadChunk | null {
    if (!buf || buf.byteLength === 0) {
      return null;
    }
    if (buf.byteLength < 3) {
      throw new Error('something wrong. buf less than 3');
    }
    if (buf[0] & 0x80) {
      throw new Error('reserved bit 1');
    }
    const module = 0x7f & buf[0];
    const func = buf[1];
    const length_type = (buf[2] >> 6) & 0x3;
    const length_extra_bytse =
      length_type === 0 ? 0 : length_type === 1 ? 1 : 3;
    if (length_type === 4) {
      throw new Error('invalid length');
    }
    let length = (buf[2] & 0x3f) << (length_extra_bytse * 8);
    let index = 3;
    let shift = length_extra_bytse;
    while (shift > 0) {
      shift--;
      length += buf[index] << (shift * 8);
      index++;
    }

    return {
      module,
      func,
      payload: buf.slice(
        3 + length_extra_bytse,
        3 + length_extra_bytse + length
      ),
      raw: buf,
      next: buf.slice(3 + length_extra_bytse + length),
    };
  }

  /**
   * json to binary
   *
   * @param json
   */
  public compress(json: any): Uint8Array | null {
    let ret: Uint8Array | null = null;

    const append = (
      module: number,
      func: number,
      payload: Uint8Array | null
    ) => {
      const frame = this.framed(module, func, payload);
      if (ret) {
        const combined = new Uint8Array(ret.length + frame.length);
        combined.set(ret, 0);
        combined.set(frame, ret.length);
        ret = combined;
      } else {
        ret = frame;
      }
    };
    this.events.on('binaryGenerated', append);
    try {
      for (const wscommand of Object.values(this.commands)) {
        wscommand.parseFromJson(json);
      }
      return ret;
    } finally {
      this.events.off('binaryGenerated', append);
    }
  }

  public binary2frame(data: Uint8Array): Payload[] {
    const payloads: Payload[] = [];
    while (data !== null) {
      const frame = this.dequeueOne(data);
      if (!frame) {
        break;
      }
      payloads.push({
        func: frame.func,
        module: frame.module,
        payload: frame.payload,
        raw: frame.raw,
      });
      data = frame.next;
    }
    return payloads;
  }

  public frame2json(frame: Payload) {
    const obj = {};
    for (const [, command] of Object.entries(this.commands)) {
      if (command.module === frame.module) {
        command.notifyFromBinary(obj, frame.func, frame.payload);
        break;
      }
    }
    return obj;
  }

  public binary2Json(data: Uint8Array) {
    const frames = this.binary2frame(data);
    const json = frames.map((f) => this.frame2json(f));
    return json;
  }

  setHw(obj: HW) {
    for (const [, command] of Object.entries(this.commands)) {
      command.setHw(obj);
    }
  }
}
