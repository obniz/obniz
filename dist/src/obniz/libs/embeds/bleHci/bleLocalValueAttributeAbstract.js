"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BleLocalValueAttributeAbstract = void 0;
const bleLocalAttributeAbstract_1 = require("./bleLocalAttributeAbstract");
/**
 * @category Use as Peripheral
 */
class BleLocalValueAttributeAbstract extends bleLocalAttributeAbstract_1.BleLocalAttributeAbstract {
    constructor(params) {
        super(params);
    }
    /** @ignore */
    _nativeBindings() {
        var _a, _b;
        const service = this.parentName === 'characteristic'
            ? (_a = this.characteristic) === null || _a === void 0 ? void 0 : _a.service
            : this.service;
        return (_b = service === null || service === void 0 ? void 0 : service.peripheral) === null || _b === void 0 ? void 0 : _b._getNimbleBindings();
    }
    /** @ignore */
    writeFromRemoteWait() {
        if (!this._nativeBindings()) {
            return super.writeFromRemoteWait();
        }
        return new Promise((resolve) => {
            this.emitter.once('onwritefromremote', (params) => resolve(params.data));
        });
    }
    /** @ignore */
    _writtenByPeer(address, data) {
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
    async writeWait(data) {
        const native = this._nativeBindings();
        if (native) {
            if (this.parentName === 'characteristic') {
                await native.writeDescriptorWait(this.characteristic.service.uuid, this.characteristic.uuid, this.uuid, data);
            }
            else {
                await native.writeCharacteristicWait(this.service.uuid, this.uuid, data);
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
    async readWait() {
        const native = this._nativeBindings();
        if (native && this.parentName === 'characteristic') {
            this.data = await native.readDescriptorWait(this.characteristic.service.uuid, this.characteristic.uuid, this.uuid);
        }
        this.notifyFromServer('onread', { data: this.data });
        return this.data;
    }
    /**
     * @ignore
     * @param notifyName
     * @param params
     */
    notifyFromServer(notifyName, params) {
        super.notifyFromServer(notifyName, params);
        this.emitter.emit(notifyName, params);
        switch (notifyName) {
            case 'onwritefromremote': {
                this._runUserCreatedFunction(this.onwritefromremote, params.address, Array.from(params.data));
                break;
            }
            case 'onreadfromremote': {
                this._runUserCreatedFunction(this.onreadfromremote, params.address);
                break;
            }
        }
    }
}
exports.BleLocalValueAttributeAbstract = BleLocalValueAttributeAbstract;
