/**
 * @packageDocumentation
 *
 * @ignore
 */

import EventEmitter from 'eventemitter3';

import {
  ObnizBleOperationFailedError,
  ObnizBleUnsupportedOperationError,
  ObnizOfflineError,
} from '../../../../../ObnizError';
import { ObnizBLE } from '../../ble';
import { descriptorPermissions, gattPermissionBits } from '../../bleHelper';
import { BleService } from '../../bleService';

interface PeripheralReply {
  event: string;
  complete: (result: any) => void;
  fail: (error: Error) => void;
}

/**
 * Device-hosted GATT server on obnizOS 8.0.0 and later.
 *
 * @ignore
 */
export class NimblePeripheralBindings extends EventEmitter<
  'stateChange' | 'accept' | 'mtuChange' | 'disconnect'
> {
  private _pending?: PeripheralReply;
  private _queue: Promise<void> = Promise.resolve();
  private _generation = 0;
  private _services?: BleService[];
  private _configuration?: Promise<void>;

  constructor(private _ble: ObnizBLE) {
    super();
  }

  public _reset() {
    this._generation++;
    this._pending?.fail(new ObnizOfflineError());
    this._configuration = undefined;
  }

  public notified(events: Record<string, any>) {
    for (const [name, result] of Object.entries(events)) {
      if (this._pending?.event === name) {
        this._pending.complete(result);
      } else if (name === 'connection_status') {
        this.emit(
          result.status === 'connected' ? 'accept' : 'disconnect',
          result.address
        );
      } else if (
        name === 'notify_read_characteristic' ||
        name === 'notify_write_characteristic'
      ) {
        const characteristic = this._ble.peripheral.findCharacteristic(result);
        if (name === 'notify_write_characteristic') {
          characteristic?._writtenByPeer(result.address, result.data);
        } else {
          characteristic?.notifyFromServer('onreadfromremote', result);
        }
      } else if (
        name === 'notify_read_descriptor' ||
        name === 'notify_write_descriptor'
      ) {
        const descriptor = this._ble.peripheral.findDescriptor(result);
        if (name === 'notify_write_descriptor') {
          descriptor?._writtenByPeer(result.address, result.data);
        } else {
          descriptor?.notifyFromServer('onreadfromremote', result);
        }
      }
    }
  }

  public async startAdvertisingWithEIRDataWait(
    advertisementData: Buffer,
    scanData: Buffer
  ): Promise<void> {
    if (!this._configuration && this._services) {
      this.setServices(this._services);
    }
    const ready = this._configuration;
    return this._serialize(async () => {
      await ready;
      await this._request(
        {
          advertisement: {
            adv_data: Array.from(advertisementData),
            scan_resp: Array.from(scanData),
          },
        },
        'advertisement_start_result'
      );
    });
  }

  public stopAdvertisingWait(): Promise<void> {
    return this._serialize(() =>
      this._request({ advertisement: null }, 'advertisement_stop_result')
    );
  }

  public setServices(services: BleService[]): void {
    if (
      services.length > 4 ||
      services.reduce((n, s) => n + s.characteristics.length, 0) > 16
    ) {
      throw new RangeError(
        'The GATT server supports up to 4 services and 16 characteristics.'
      );
    }
    const uuids = new Set<string>();
    let descriptorCount = 0;
    const definitions = services.map((service) => {
      this._checkUuid(service.uuid, uuids);
      const charUuids = new Set<string>();
      return {
        uuid: service.uuid,
        characteristics: service.characteristics.map((c) => {
          this._checkUuid(c.uuid, charUuids);
          if (c._requiresSecurity) {
            throw new Error('Secure GATT characteristics are unsupported.');
          }
          const subscribable =
            c.properties.includes('notify') ||
            c.properties.includes('indicate');
          const descriptorUuids = new Set<string>();
          const descriptors: any[] = [];
          for (const d of c.descriptors) {
            this._checkUuid(d.uuid, descriptorUuids);
            if (d.uuid === '2902') {
              // obnizOS adds it to characteristics that notify or indicate.
              if (!subscribable) {
                throw this._unsupported(
                  'the 2902 descriptor without notify or indicate'
                );
              }
              continue;
            }
            const value: number[] = Array.from(d.toJSON().data || []);
            this._checkValue(value);
            descriptors.push({
              uuid: d.uuid,
              permissions: descriptorPermissions(d.permissions),
              data: value,
            });
          }
          descriptorCount += descriptors.length;
          if (descriptorCount > 16) {
            throw new RangeError(
              'The GATT server supports up to 16 descriptors.'
            );
          }
          const data: number[] = Array.from(c.toJSON().data || []);
          this._checkValue(data);
          gattPermissionBits(c.properties, c.permissions);
          return {
            uuid: c.uuid,
            properties: c.properties,
            ...(c.permissions === undefined
              ? {}
              : { permissions: c.permissions }),
            data,
            ...(descriptors.length ? { descriptors } : {}),
          };
        }),
      };
    });
    this._services = services.slice();
    const ready = this._serialize(() =>
      this._request({ set_services: definitions }, 'set_services_result')
    );
    this._configuration = ready;
    // addService() is synchronous. startWait() also awaits this result.
    ready.catch((error) => {
      if (this._configuration === ready) {
        this._configuration = undefined;
        this._ble.Obniz.error(error);
      }
    });
  }

  public writeCharacteristicWait(
    service: string,
    characteristic: string,
    data: number[]
  ): Promise<void> {
    const value: number[] = Array.from(data);
    this._checkValue(value);
    const ready = this._configuration;
    return this._serialize(async () => {
      await ready;
      await this._request(
        {
          peripheral: {
            write_characteristic: {
              service_uuid: service,
              characteristic_uuid: characteristic,
              data: value,
            },
          },
        },
        'write_characteristic_result'
      );
    });
  }

  public writeDescriptorWait(
    service: string,
    characteristic: string,
    descriptor: string,
    data: number[]
  ): Promise<void> {
    const value: number[] = Array.from(data);
    this._checkValue(value);
    const ready = this._configuration;
    return this._serialize(async () => {
      await ready;
      await this._request(
        {
          peripheral: {
            write_descriptor: {
              service_uuid: service,
              characteristic_uuid: characteristic,
              descriptor_uuid: descriptor,
              data: value,
            },
          },
        },
        'write_descriptor_result'
      );
    });
  }

  public readDescriptorWait(
    service: string,
    characteristic: string,
    descriptor: string
  ): Promise<number[]> {
    const ready = this._configuration;
    return this._serialize(async () => {
      await ready;
      const result = await this._request(
        {
          peripheral: {
            read_descriptor: {
              service_uuid: service,
              characteristic_uuid: characteristic,
              descriptor_uuid: descriptor,
            },
          },
        },
        'read_descriptor_result'
      );
      return Array.from(result?.data || []) as number[];
    });
  }

  public notifyCharacteristic(service: string, characteristic: string) {
    this._ble.Obniz.send({
      ble: {
        peripheral: {
          notify_characteristic: {
            service_uuid: service,
            characteristic_uuid: characteristic,
          },
        },
      },
    });
  }

  private _checkUuid(uuid: string, known: Set<string>) {
    if (!/^(?:[0-9a-f]{4}|[0-9a-f]{32})$/i.test(uuid) || known.has(uuid)) {
      throw new Error('Expected a unique 16-bit or 128-bit GATT UUID: ' + uuid);
    }
    known.add(uuid);
  }

  private _checkValue(value: number[]) {
    if (
      value.length > 512 ||
      value.some((v) => !Number.isInteger(v) || v < 0 || v > 255)
    ) {
      throw new RangeError(
        'GATT attribute data must contain at most 512 bytes.'
      );
    }
  }

  private _serialize<T>(action: () => Promise<T>): Promise<T> {
    const generation = this._generation;
    const result = this._queue.then(() => {
      if (generation !== this._generation) {
        throw new ObnizOfflineError();
      }
      return action();
    });
    this._queue = result.then(
      () => undefined,
      () => undefined
    );
    return result;
  }

  private _request(command: any, event: string): Promise<any> {
    return new Promise<any>((resolve, reject) => {
      const finish = (error?: Error, result?: any) => {
        clearTimeout(timeout);
        this._pending = undefined;
        if (error) reject(error);
        else resolve(result);
      };
      const timeout = setTimeout(
        () => finish(new ObnizBleOperationFailedError(event, 'timeout')),
        10000
      );
      this._pending = {
        event,
        complete: (result) => {
          const ok = result === 0 || result?.result === 'success';
          finish(
            ok
              ? undefined
              : new ObnizBleOperationFailedError(
                  event,
                  String(result?.result ?? result)
                ),
            result
          );
        },
        fail: (error) => finish(error),
      };
      try {
        this._ble.Obniz.send({ ble: command });
      } catch (error) {
        finish(error as Error);
      }
    });
  }

  public async setExtendedAdvertisingParametersWait(
    ...args: any[]
  ): Promise<any> {
    throw this._unsupported('extended advertisement');
  }

  public async setExtendedAdvertisingDataWait(...args: any[]): Promise<any> {
    throw this._unsupported('extended advertisement');
  }

  public async setExtendedAdvertisingScanResponseDataWait(
    ...args: any[]
  ): Promise<any> {
    throw this._unsupported('extended advertisement');
  }

  public async startExtendedAdvertisingWait(...args: any[]): Promise<any> {
    throw this._unsupported('extended advertisement');
  }

  public async stopExtendedAdvertisingWait(...args: any[]): Promise<any> {
    // nothing is advertising.
  }

  private _unsupported(operation: string) {
    return new ObnizBleUnsupportedOperationError(
      operation,
      this._ble.Obniz.firmware_ver || 'unknown'
    );
  }
}
