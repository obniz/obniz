import { Obniz } from '../../Obniz';
import { ComponentAbstract } from '../ComponentAbstact';

import semver from 'semver';

export class Storage extends ComponentAbstract {
  public schemaBasePath(): string {
    return 'storage';
  }
  protected _reset(): void {
    // What should I do?
  }
  // Boards that got file storage with a later obnizOS (it uses flash that held
  // the factory app) name that version in their hardware definition.
  private _minFirmwareMajor: number;

  constructor(obniz: Obniz, info: { [k: string]: any }) {
    super(obniz);
    this._minFirmwareMajor = Number(info && info.min_firmware_major) || 0;
  }

  private _requireFirmware(major: number): void {
    major = Math.max(major, this._minFirmwareMajor);
    if (semver.major(this.Obniz.firmware_ver!) < major) {
      throw new Error(`Please update obniz firmware >= ${major}.0.0`);
    }
  }

  public save(fileName: string, data: number[]): void {
    this._requireFirmware(4);
    const obj = {
      storage: {
        save: {
          fileName,
          data,
        },
      },
    };
    this.Obniz.send(obj);
  }

  public savePluginLua(lua_script: string | number[] | Buffer): void {
    this._requireFirmware(7);
    let send_data = null;
    if (this.Obniz.isNode && lua_script instanceof Buffer) {
      send_data = [...lua_script];
    } else if (lua_script.constructor === Array) {
      send_data = lua_script;
    } else if (typeof lua_script === 'string') {
      const buf = Buffer.from(lua_script);
      send_data = [...buf];
    }
    if (!send_data) {
      throw new Error(`no correct lua_script supplied`);
    }
    this.save('plua', send_data);
  }

  public async readWait(fileName: string): Promise<number[]> {
    this._requireFirmware(4);
    const obj = {
      storage: {
        read: {
          fileName,
        },
      },
    };
    const json = await this.sendAndReceiveJsonWait(
      obj,
      '/response/storage/read'
    );
    return json.read;
  }
}
