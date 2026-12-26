/**
 * @packageDocumentation
 * @module ObnizCore.Components.Ble.Hci
 */
import { BleDeviceAddress } from './bleTypes';
import { BleLocalAttributeAbstract } from './bleLocalAttributeAbstract';

/**
 * @category Use as Peripheral
 */
export class BleLocalValueAttributeAbstract<
  ParentClass,
  ChildrenClass
> extends BleLocalAttributeAbstract<ParentClass, ChildrenClass> {
  constructor(params: any) {
    super(params);
  }

  /** @ignore */
  protected _nativeBindings() {
    const service =
      this.parentName === 'characteristic'
        ? this.characteristic?.service
        : this.service;
    return service?.peripheral?._getNimbleBindings();
  }

  /** @ignore */
  public writeFromRemoteWait(): Promise<number[]> {
    if (!this._nativeBindings()) {
      return super.writeFromRemoteWait();
    }
    return new Promise((resolve) => {
      this.emitter.once('onwritefromremote', (params) => resolve(params.data));
    });
  }

  /** @ignore */
  public _writtenByPeer(address: BleDeviceAddress, data: number[]) {
    this.data = data;
    this.notifyFromServer('onwritefromremote', { address, data });
  }

  /**
   * This writes dataArray.
   * It throws an error when failed.
   *
   * ```javascript
   * // Javascript Example
   * await attr.writeWait([0xf0,0x27]);
   * console.log("write success");
   * ```
   *
   * @param data
   */
  public async writeWait(data: any): Promise<boolean> {
    const native = this._nativeBindings();
    if (native) {
      if (this.parentName === 'characteristic') {
        await native.writeDescriptorWait(
          this.characteristic.service.uuid,
          this.characteristic.uuid,
          this.uuid,
          data
        );
      } else {
        await native.writeCharacteristicWait(
          this.service.uuid,
          this.uuid,
          data
        );
      }
    }
    this.data = data;
    this.notifyFromServer('onwrite', { result: 'success' });
    return true;
  }

  /**
   * It reads data.
   *
   * Even you wrote string or number, it returns binary array.
   * It throws an error when failed.
   *
   * ```javascript
   * // Javascript Example
   * let data =  await attr.readWait()
   *  console.log("data: " , data );
   * ```
   */
  public async readWait(): Promise<number[]> {
    const native = this._nativeBindings();
    if (native && this.parentName === 'characteristic') {
      this.data = await native.readDescriptorWait(
        this.characteristic.service.uuid,
        this.characteristic.uuid,
        this.uuid
      );
    }
    this.notifyFromServer('onread', { data: this.data });
    return this.data;
  }

  /**
   * @ignore
   * @param notifyName
   * @param params
   */
  public notifyFromServer(notifyName: any, params: any) {
    super.notifyFromServer(notifyName, params);
    this.emitter.emit(notifyName, params);
    switch (notifyName) {
      case 'onwritefromremote': {
        this._runUserCreatedFunction(
          this.onwritefromremote,
          params.address,
          Array.from(params.data)
        );
        break;
      }
      case 'onreadfromremote': {
        this._runUserCreatedFunction(this.onreadfromremote, params.address);
        break;
      }
    }
  }
}
