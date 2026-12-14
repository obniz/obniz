"use strict";
/**
 * @packageDocumentation
 *
 * @ignore
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NimblePeripheralBindings = void 0;
const eventemitter3_1 = __importDefault(require("eventemitter3"));
const ObnizError_1 = require("../../../../../ObnizError");
const bleHelper_1 = require("../../bleHelper");
/**
 * Device-hosted GATT server on obnizOS 8.0.0 and later.
 *
 * @ignore
 */
class NimblePeripheralBindings extends eventemitter3_1.default {
    constructor(_ble) {
        super();
        this._ble = _ble;
        this._queue = Promise.resolve();
        this._generation = 0;
    }
    _reset() {
        var _a;
        this._generation++;
        (_a = this._pending) === null || _a === void 0 ? void 0 : _a.fail(new ObnizError_1.ObnizOfflineError());
        this._configuration = undefined;
    }
    notified(events) {
        var _a;
        for (const [name, result] of Object.entries(events)) {
            if (((_a = this._pending) === null || _a === void 0 ? void 0 : _a.event) === name) {
                this._pending.complete(result);
            }
            else if (name === 'connection_status') {
                this.emit(result.status === 'connected' ? 'accept' : 'disconnect', result.address);
            }
            else if (name === 'notify_read_characteristic' ||
                name === 'notify_write_characteristic') {
                const characteristic = this._ble.peripheral.findCharacteristic(result);
                if (name === 'notify_write_characteristic') {
                    characteristic === null || characteristic === void 0 ? void 0 : characteristic._writtenByPeer(result.address, result.data);
                }
                else {
                    characteristic === null || characteristic === void 0 ? void 0 : characteristic.notifyFromServer('onreadfromremote', result);
                }
            }
            else if (name === 'notify_read_descriptor' ||
                name === 'notify_write_descriptor') {
                const descriptor = this._ble.peripheral.findDescriptor(result);
                if (name === 'notify_write_descriptor') {
                    descriptor === null || descriptor === void 0 ? void 0 : descriptor._writtenByPeer(result.address, result.data);
                }
                else {
                    descriptor === null || descriptor === void 0 ? void 0 : descriptor.notifyFromServer('onreadfromremote', result);
                }
            }
        }
    }
    async startAdvertisingWithEIRDataWait(advertisementData, scanData) {
        if (!this._configuration && this._services) {
            this.setServices(this._services);
        }
        const ready = this._configuration;
        return this._serialize(async () => {
            await ready;
            await this._request({
                advertisement: {
                    adv_data: Array.from(advertisementData),
                    scan_resp: Array.from(scanData),
                },
            }, 'advertisement_start_result');
        });
    }
    stopAdvertisingWait() {
        return this._serialize(() => this._request({ advertisement: null }, 'advertisement_stop_result'));
    }
    setServices(services) {
        if (services.length > 4 ||
            services.reduce((n, s) => n + s.characteristics.length, 0) > 16) {
            throw new RangeError('The GATT server supports up to 4 services and 16 characteristics.');
        }
        const uuids = new Set();
        let descriptorCount = 0;
        const definitions = services.map((service) => {
            this._checkUuid(service.uuid, uuids);
            const charUuids = new Set();
            return {
                uuid: service.uuid,
                characteristics: service.characteristics.map((c) => {
                    this._checkUuid(c.uuid, charUuids);
                    if (c._requiresSecurity) {
                        throw new Error('Secure GATT characteristics are unsupported.');
                    }
                    const subscribable = c.properties.includes('notify') ||
                        c.properties.includes('indicate');
                    const descriptorUuids = new Set();
                    const descriptors = [];
                    for (const d of c.descriptors) {
                        this._checkUuid(d.uuid, descriptorUuids);
                        if (d.uuid === '2902') {
                            // obnizOS adds it to characteristics that notify or indicate.
                            if (!subscribable) {
                                throw this._unsupported('the 2902 descriptor without notify or indicate');
                            }
                            continue;
                        }
                        const value = Array.from(d.toJSON().data || []);
                        this._checkValue(value);
                        descriptors.push({
                            uuid: d.uuid,
                            permissions: (0, bleHelper_1.descriptorPermissions)(d.permissions),
                            data: value,
                        });
                    }
                    descriptorCount += descriptors.length;
                    if (descriptorCount > 16) {
                        throw new RangeError('The GATT server supports up to 16 descriptors.');
                    }
                    const data = Array.from(c.toJSON().data || []);
                    this._checkValue(data);
                    (0, bleHelper_1.gattPermissionBits)(c.properties, c.permissions);
                    return Object.assign(Object.assign(Object.assign({ uuid: c.uuid, properties: c.properties }, (c.permissions === undefined
                        ? {}
                        : { permissions: c.permissions })), { data }), (descriptors.length ? { descriptors } : {}));
                }),
            };
        });
        this._services = services.slice();
        const ready = this._serialize(() => this._request({ set_services: definitions }, 'set_services_result'));
        this._configuration = ready;
        // addService() is synchronous. startWait() also awaits this result.
        ready.catch((error) => {
            if (this._configuration === ready) {
                this._configuration = undefined;
                this._ble.Obniz.error(error);
            }
        });
    }
    writeCharacteristicWait(service, characteristic, data) {
        const value = Array.from(data);
        this._checkValue(value);
        const ready = this._configuration;
        return this._serialize(async () => {
            await ready;
            await this._request({
                peripheral: {
                    write_characteristic: {
                        service_uuid: service,
                        characteristic_uuid: characteristic,
                        data: value,
                    },
                },
            }, 'write_characteristic_result');
        });
    }
    writeDescriptorWait(service, characteristic, descriptor, data) {
        const value = Array.from(data);
        this._checkValue(value);
        const ready = this._configuration;
        return this._serialize(async () => {
            await ready;
            await this._request({
                peripheral: {
                    write_descriptor: {
                        service_uuid: service,
                        characteristic_uuid: characteristic,
                        descriptor_uuid: descriptor,
                        data: value,
                    },
                },
            }, 'write_descriptor_result');
        });
    }
    readDescriptorWait(service, characteristic, descriptor) {
        const ready = this._configuration;
        return this._serialize(async () => {
            await ready;
            const result = await this._request({
                peripheral: {
                    read_descriptor: {
                        service_uuid: service,
                        characteristic_uuid: characteristic,
                        descriptor_uuid: descriptor,
                    },
                },
            }, 'read_descriptor_result');
            return Array.from((result === null || result === void 0 ? void 0 : result.data) || []);
        });
    }
    notifyCharacteristic(service, characteristic) {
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
    _checkUuid(uuid, known) {
        if (!/^(?:[0-9a-f]{4}|[0-9a-f]{32})$/i.test(uuid) || known.has(uuid)) {
            throw new Error('Expected a unique 16-bit or 128-bit GATT UUID: ' + uuid);
        }
        known.add(uuid);
    }
    _checkValue(value) {
        if (value.length > 512 ||
            value.some((v) => !Number.isInteger(v) || v < 0 || v > 255)) {
            throw new RangeError('GATT attribute data must contain at most 512 bytes.');
        }
    }
    _serialize(action) {
        const generation = this._generation;
        const result = this._queue.then(() => {
            if (generation !== this._generation) {
                throw new ObnizError_1.ObnizOfflineError();
            }
            return action();
        });
        this._queue = result.then(() => undefined, () => undefined);
        return result;
    }
    _request(command, event) {
        return new Promise((resolve, reject) => {
            const finish = (error, result) => {
                clearTimeout(timeout);
                this._pending = undefined;
                if (error)
                    reject(error);
                else
                    resolve(result);
            };
            const timeout = setTimeout(() => finish(new ObnizError_1.ObnizBleOperationFailedError(event, 'timeout')), 10000);
            this._pending = {
                event,
                complete: (result) => {
                    var _a;
                    const ok = result === 0 || (result === null || result === void 0 ? void 0 : result.result) === 'success';
                    finish(ok
                        ? undefined
                        : new ObnizError_1.ObnizBleOperationFailedError(event, String((_a = result === null || result === void 0 ? void 0 : result.result) !== null && _a !== void 0 ? _a : result)), result);
                },
                fail: (error) => finish(error),
            };
            try {
                this._ble.Obniz.send({ ble: command });
            }
            catch (error) {
                finish(error);
            }
        });
    }
    async setExtendedAdvertisingParametersWait(...args) {
        throw this._unsupported('extended advertisement');
    }
    async setExtendedAdvertisingDataWait(...args) {
        throw this._unsupported('extended advertisement');
    }
    async setExtendedAdvertisingScanResponseDataWait(...args) {
        throw this._unsupported('extended advertisement');
    }
    async startExtendedAdvertisingWait(...args) {
        throw this._unsupported('extended advertisement');
    }
    async stopExtendedAdvertisingWait(...args) {
        // nothing is advertising.
    }
    _unsupported(operation) {
        return new ObnizError_1.ObnizBleUnsupportedOperationError(operation, this._ble.Obniz.firmware_ver || 'unknown');
    }
}
exports.NimblePeripheralBindings = NimblePeripheralBindings;
