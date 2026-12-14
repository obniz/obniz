"use strict";
/**
 * @packageDocumentation
 *
 * BLE bindings for obnizOS >= 8.0.0.
 *
 * obnizOS 8 runs the BLE host stack (NimBLE) on the device and
 * no longer accepts raw HCI. Instead it accepts the library based
 * ble commands (scan / connect / get_services / read_characteristic ...).
 * This file implements the same interface as protocol/central/bindings.ts
 * (NobleBindings) on top of those commands, so that ObnizBLE,
 * BleRemotePeripheral and all BLE parts work without changes.
 *
 * @ignore
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NimbleBindings = void 0;
const eventemitter3_1 = __importDefault(require("eventemitter3"));
const ObnizError_1 = require("../../../../../ObnizError");
const bleHelper_1 = __importDefault(require("../../bleHelper"));
const gap_1 = require("../central/gap");
/** ble wscommand function numbers (WSCommandBle) */
const Func = {
    initialize: 41,
    deinitialize: 42,
    scanStart: 4,
    scanStop: 5,
    connect: 7,
    services: 8,
    characteristics: 9,
    writeCharacteristic: 10,
    readCharacteristic: 11,
    registerNotify: 12,
    unregisterNotify: 13,
    descriptors: 14,
    writeDescriptor: 15,
    readDescriptor: 16,
    pairing: 46,
    passkey: 47,
    bondGet: 48,
    bondSet: 49,
    bondDelete: 50,
};
const AdvEventType = {
    connectable_advertisemnt: 0x00,
    connectable_directed_advertisemnt: 0x01,
    scannable_advertising: 0x02,
    non_connectable_advertising: 0x03,
    scan_response: 0x04,
};
const PropertyNames = {
    broadcast: 'broadcast',
    read: 'read',
    write_without_response: 'writeWithoutResponse',
    write: 'write',
    notify: 'notify',
    indicate: 'indicate',
    auth: 'authenticatedSignedWrites',
    extended_properties: 'extendedProperties',
};
const ConnectTimeout = 90 * 1000;
const GattTimeout = 30 * 1000;
const CommandTimeout = 30 * 1000;
// A passkey may have to be read from the peripheral and typed by a person.
const PairingTimeout = 90 * 1000;
/** obnizOS takes at most this many device filters with a scan. */
const MaxScanFilters = 16;
/** Longest advertisement data, so the longest pattern that can occur in one. */
const MaxScanFilterPatternLength = 31;
/** The ATT MTU of a link on which no MTU was exchanged. */
const DefaultMtu = 23;
/** Errors of commands that obnizOS refused before it did anything. */
const rejections = new WeakSet();
const isRejection = (error) => typeof error === 'object' && error !== null && rejections.has(error);
const toHex = (bytes) => Buffer.from(bytes).toString('hex');
/**
 * Max scan duration(sec) accepted by obnizOS.
 * Scanning is stopped by BleScan with scan_stop command.
 */
const MaxControllerScanSeconds = 655; // 16-bit duration in 10 ms units
/**
 * @ignore
 */
class NimbleBindings extends eventemitter3_1.default {
    constructor(obniz) {
        super();
        this._connectable = {};
        this._signalings = {};
        this._addresseTypes = {};
        this._connected = {};
        this._discoveredDescriptors = {};
        this._scanServiceUuids = null;
        this._scanning = false;
        this._scanAllowDuplicates = false;
        this._scanReported = new Set();
        // Results are taken only between the start and the stop request of a scan.
        this._scanAccepting = false;
        this._scanStopping = null;
        this._scanFilters = [];
        // What the scan start of this obnizOS takes. A refused start lowers it.
        //  2: extended advertisements, received on LE 1M and LE Coded
        //  1: options and device filters
        //  0: obnizOS 8.0.0-beta.7 and earlier: the 5 byte start. Results are filtered here.
        this._scanStartLevel = 2;
        // The PHY each peripheral was last found on.
        this._primaryPhys = {};
        this._pairings = {};
        // Pairing options of connections that are about to be made.
        this._connectPairingOptions = {};
        this._pending = [];
        this._queues = {};
        this._connectQueue = Promise.resolve();
        this._pongObservers = [];
        this.debugHandler = () => {
            // do nothing.
        };
        this._obniz = obniz;
        // Gap is used only for parsing/merging advertisement data.
        this._gap = new gap_1.Gap(new eventemitter3_1.default());
        this._gap.on('discover', this.onDiscover.bind(this));
    }
    /**
     * @ignore
     * @private
     */
    _reset() {
        const error = new ObnizError_1.ObnizOfflineError();
        const pending = this._pending;
        this._pending = [];
        for (const req of pending) {
            if (req.timer) {
                clearTimeout(req.timer);
            }
            req.reject(error);
        }
        for (const cb of this._pongObservers) {
            this._obniz.removePongObserver(cb);
        }
        this._pongObservers = [];
        this._addresseTypes = {};
        this._connectable = {};
        this._connected = {};
        this._signalings = {};
        this._discoveredDescriptors = {};
        this._scanServiceUuids = null;
        this._scanning = false;
        this._scanReported.clear();
        this._scanAccepting = false;
        this._scanStopping = null;
        this._scanFilters = [];
        this._scanStartLevel = 2;
        this._primaryPhys = {};
        this._pairings = {};
        this._connectPairingOptions = {};
        this._queues = {};
        this._connectQueue = Promise.resolve();
        this._gap._reset();
    }
    /**
     * Initialize BLE on obnizOS. It throws when the device rejected (ex: BLE is used by Lua)
     */
    async initWait() {
        await this._requestWait({
            func: Func.initialize,
            name: 'initialize',
            json: { initialize: true },
            timeout: CommandTimeout,
        });
    }
    async resetWait() {
        await this._requestWait({
            func: Func.deinitialize,
            name: 'deinitialize',
            json: { deinitialize: true },
            timeout: CommandTimeout,
        });
        await this.initWait();
    }
    addPeripheralData(uuid, addressType) {
        if (!this._addresseTypes[uuid]) {
            this._addresseTypes[uuid] = addressType;
            this._connectable[uuid] = true;
        }
    }
    async startScanningWait(serviceUuids, allowDuplicates, activeScan, duration, phys = {}) {
        // BLE extended controllers accept at most 655 whole seconds. The public
        // scan timer still ends longer scans at the requested time.
        const seconds = duration && duration > 0 ? Math.ceil(duration) + 1 : 0;
        const sec = seconds <= MaxControllerScanSeconds ? seconds : 0;
        if (this._scanning) {
            // NimBLE rejects starting discovery while discovering.
            await this.stopScanningWait();
        }
        else if (this._scanStopping) {
            // A stop that was not awaited. Results of that scan arrive until it is
            // confirmed and must not be taken as results of this one.
            await this._scanStopping.catch(() => undefined);
        }
        this._scanServiceUuids = serviceUuids !== null && serviceUuids !== void 0 ? serviceUuids : null;
        this._scanAllowDuplicates = !!allowDuplicates;
        this._scanReported.clear();
        this._gap._reset();
        this._scanAccepting = true;
        const start = (scan) => this._requestWait({
            func: Func.scanStart,
            name: 'scan start',
            json: { scan },
            timeout: CommandTimeout,
        });
        const basic = { duration: sec, active: !!activeScan };
        const withOptions = Object.assign(Object.assign(Object.assign({}, basic), { duplicate: this._scanAllowDuplicates, compact: true }), (this._scanFilters.length ? { filters: this._scanFilters } : {}));
        const requests = [
            basic,
            withOptions,
            Object.assign(Object.assign(Object.assign(Object.assign({}, withOptions), { extended: true }), (phys.usePhy1m === false ? { phy_1m: false } : {})), (phys.usePhyCoded === false ? { phy_coded: false } : {})),
        ];
        try {
            for (let level = this._scanStartLevel;; level--) {
                try {
                    await start(requests[level]);
                    // An obnizOS that did not know a start is asked for less from now on.
                    this._scanStartLevel = level;
                    break;
                }
                catch (e) {
                    if (!isRejection(e) || level === 0) {
                        throw e;
                    }
                }
            }
        }
        catch (e) {
            this._scanAccepting = false;
            throw e;
        }
        this._scanning = true;
    }
    /**
     * Advertisements to report in the scans started from now on. obnizOS drops
     * the others, which saves the traffic of a crowded place.
     * Too many filters or a pattern that cannot occur in an advertisement
     * turn the filtering on the device off.
     */
    setScanFilters(filters) {
        const list = filters || [];
        const usable = list.length <= MaxScanFilters &&
            list.every((filter) => 'address' in filter ||
                (filter.data.length >= 1 &&
                    filter.data.length <= MaxScanFilterPatternLength));
        this._scanFilters = usable
            ? list.map((filter) => 'address' in filter
                ? { address: filter.address }
                : { data: Array.from(filter.data) })
            : [];
    }
    async startExtendedScanningWait(serviceUuids, allowDuplicates, activeScan, usePhy1m, usePhyCoded, duration) {
        if (!usePhy1m && !usePhyCoded) {
            throw new ObnizError_1.ObnizBleInvalidParameterError('Please make either true', `usePhy1M:${usePhy1m} usePhyCoded:${usePhyCoded}`);
        }
        // Hardware without BLE 5 scans on LE 1M whatever is asked, as it always did.
        await this.startScanningWait(serviceUuids, allowDuplicates, activeScan, duration, { usePhy1m, usePhyCoded });
    }
    async stopScanningWait() {
        this._scanning = false;
        this._scanAccepting = false;
        const stopping = this._requestWait({
            func: Func.scanStop,
            name: 'scan stop',
            json: { scan: null },
            timeout: CommandTimeout,
        });
        this._scanStopping = stopping;
        try {
            await stopping;
        }
        finally {
            if (this._scanStopping === stopping) {
                this._scanStopping = null;
            }
        }
    }
    async stopExtendedScanningWait() {
        await this.stopScanningWait();
    }
    async connectWait(peripheralUuid, mtu, onConnectCallback, phys = {}) {
        const addressType = this._addresseTypes[peripheralUuid];
        if (!addressType) {
            throw new ObnizError_1.ObnizBleUnknownPeripheralError(peripheralUuid);
        }
        // NimBLE accept only one pending connection at a time.
        // obnizOS stops scanning before connecting.
        this._scanning = false;
        // The peripheral may ask for security as soon as it is connected, before
        // anything else can be sent. obnizOS is told what it needs for that first.
        const pairing = this._connectPairingOptions[peripheralUuid];
        delete this._connectPairingOptions[peripheralUuid];
        let importedKeys;
        const request = (options) => this._requestWait({
            func: Func.connect,
            name: 'connect',
            address: peripheralUuid,
            json: {
                connect: Object.assign({ address: peripheralUuid, address_type: addressType === 'random' || addressType === 'rpa_random'
                        ? 'random'
                        : 'public' }, options),
            },
            timeout: ConnectTimeout,
            collector: (key, value, done) => {
                if (key !== 'status_update' || value.address !== peripheralUuid) {
                    return false;
                }
                if (value.status === 'connected') {
                    // Before anything that follows in the same message is handled.
                    this._connected[peripheralUuid] = true;
                    this._signalings[peripheralUuid] = {
                        connectionParameterUpdateAccept: true,
                    };
                    this._pairings[peripheralUuid] = {
                        options: pairing || {},
                        keys: null,
                        running: null,
                        importedKeys,
                    };
                    done(null, value.mtu);
                }
                else {
                    done(new ObnizError_1.ObnizBleOperationFailedError('connect', 'connection was not established (rejected or timed out on device)', peripheralUuid));
                }
                return true;
            },
        });
        const doPromise = this._connectQueue
            .catch(() => {
            // ignore previous error
        })
            .then(async () => {
            if ((pairing === null || pairing === void 0 ? void 0 : pairing.keys) &&
                (await this._importKeysWait(peripheralUuid, pairing.keys))) {
                importedKeys = pairing.keys;
            }
            const options = Object.assign(Object.assign({}, (mtu === null || mtu === undefined ? { mtu_exchange: false } : {})), ((pairing === null || pairing === void 0 ? void 0 : pairing.passkeyCallback) ? { passkey_input: true } : {}));
            // An obnizOS that does not know an option refuses the request. It is asked
            // again without the PHYs, then as obnizOS 8.0.0-beta.7 and earlier are asked.
            const requests = [Object.assign(Object.assign({}, options), phys), options, {}].filter((one, index, all) => index === 0 ||
                Object.keys(one).length < Object.keys(all[index - 1]).length);
            try {
                for (let i = 0;; i++) {
                    try {
                        return await request(requests[i]);
                    }
                    catch (e) {
                        if (!isRejection(e) || i + 1 === requests.length) {
                            throw e;
                        }
                    }
                }
            }
            catch (e) {
                if (importedKeys) {
                    // obnizOS forgets keys when a connection ends. There was none.
                    this._forgetKeys(peripheralUuid);
                }
                throw e;
            }
        })
            .then((negotiated) => {
            if (onConnectCallback && typeof onConnectCallback === 'function') {
                onConnectCallback();
            }
            // The MTU in use, as the HCI bindings return it.
            return typeof negotiated === 'number' ? negotiated : DefaultMtu;
        });
        this._connectQueue = doPromise;
        return doPromise;
    }
    /**
     * Pairing options of the next connection to the peripheral. With them
     * obnizOS can serve a peripheral that asks for security right after it
     * was connected: it has the stored keys and knows that a passkey can be entered.
     */
    setConnectPairingOption(peripheralUuid, options) {
        if (options) {
            this._connectPairingOptions[peripheralUuid] = options;
        }
        else {
            delete this._connectPairingOptions[peripheralUuid];
        }
    }
    async connectExtendedWait(peripheralUuid, mtu, onConnectCallback, usePhy1m = true, usePhy2m = true, usePhyCoded = true) {
        if (!usePhy1m && !usePhyCoded && !usePhy2m) {
            throw new ObnizError_1.ObnizBleInvalidParameterError('Please make either true', `usePhy1M:${usePhy1m} usePhy2M:${usePhy2m} usePhyCoded:${usePhyCoded}`);
        }
        // The connection is begun on LE Coded as well when the peripheral was found
        // there or was not found by a scan, and only there when LE 1M is not wanted.
        // A peripheral found on LE 1M is connected as it always was.
        const coded = usePhyCoded && (this._primaryPhys[peripheralUuid] !== '1m' || !usePhy1m);
        return await this.connectWait(peripheralUuid, mtu, onConnectCallback, coded ? Object.assign({ phy_coded: true }, (usePhy1m ? {} : { phy_1m: false })) : {});
    }
    disconnect(peripheralUuid) {
        this._requestWait({
            func: Func.connect,
            name: 'disconnect',
            address: peripheralUuid,
            json: { disconnect: { address: peripheralUuid } },
            timeout: CommandTimeout,
        }).catch((e) => {
            // device does not know the connection. treat it as disconnected.
            this.debug(`disconnect failed ${e}`);
            this._onDisconnected(peripheralUuid, e);
        });
    }
    async updateRssiWait(peripheralUuid) {
        throw this._unsupported('reading RSSI of connection');
    }
    async setDefaultPhyWait(usePhy1m, usePhy2m, usePhyCoded) {
        throw this._unsupported('setDefaultPhyWait');
    }
    async readPhyWait(address) {
        throw this._unsupported('readPhyWait');
    }
    async setPhyWait(address, usePhy1m, usePhy2m, usePhyCoded, useCodedModeS8, useCodedModeS2) {
        throw this._unsupported('setPhyWait');
    }
    async discoverServicesWait(peripheralUuid, uuids) {
        const filter = (uuids || []).map((e) => this._uuid(e));
        return await this._gattWait(peripheralUuid, async () => {
            const services = await this._requestWait({
                func: Func.services,
                name: 'service discovery',
                address: peripheralUuid,
                json: { get_services: { address: peripheralUuid } },
                timeout: GattTimeout,
                collector: this._listCollector('get_service_result', 'get_service_result_finish', peripheralUuid, {}, (v) => this._uuid(v.service_uuid)),
            });
            if (filter.length === 0) {
                return services;
            }
            return services.filter((e) => filter.includes(e));
        });
    }
    async discoverIncludedServicesWait(peripheralUuid, serviceUuid, serviceUuids) {
        throw this._unsupported('included service discovery');
    }
    async discoverCharacteristicsWait(peripheralUuid, serviceUuid, characteristicUuids) {
        const svc = this._uuid(serviceUuid);
        const filter = (characteristicUuids || []).map((e) => this._uuid(e));
        return await this._gattWait(peripheralUuid, async () => {
            const chars = await this._requestWait({
                func: Func.characteristics,
                name: 'characteristic discovery',
                address: peripheralUuid,
                json: {
                    get_characteristics: {
                        address: peripheralUuid,
                        service_uuid: svc,
                    },
                },
                timeout: GattTimeout,
                collector: this._listCollector('get_characteristic_result', 'get_characteristic_result_finish', peripheralUuid, { service_uuid: svc }, (v) => ({
                    uuid: this._uuid(v.characteristic_uuid),
                    properties: (v.properties || []).map((p) => PropertyNames[p] || p),
                })),
            });
            if (filter.length === 0) {
                return chars;
            }
            return chars.filter((e) => filter.includes(e.uuid));
        });
    }
    async readWait(peripheralUuid, serviceUuid, characteristicUuid) {
        const svc = this._uuid(serviceUuid);
        const chr = this._uuid(characteristicUuid);
        return await this._gattWait(peripheralUuid, async () => {
            const data = await this._requestWait({
                func: Func.readCharacteristic,
                name: 'read characteristic',
                address: peripheralUuid,
                json: {
                    read_characteristic: {
                        address: peripheralUuid,
                        service_uuid: svc,
                        characteristic_uuid: chr,
                    },
                },
                timeout: GattTimeout,
                collector: this._resultCollector('read_characteristic_result', 'read characteristic', peripheralUuid, { service_uuid: svc, characteristic_uuid: chr }, (v) => v.data || []),
            });
            return Buffer.from(data);
        });
    }
    async writeWait(peripheralUuid, serviceUuid, characteristicUuid, data, withoutResponse) {
        const svc = this._uuid(serviceUuid);
        const chr = this._uuid(characteristicUuid);
        await this._gattWait(peripheralUuid, async () => {
            await this._requestWait({
                func: Func.writeCharacteristic,
                name: 'write characteristic',
                address: peripheralUuid,
                json: {
                    write_characteristic: {
                        address: peripheralUuid,
                        service_uuid: svc,
                        characteristic_uuid: chr,
                        data: Array.from(data),
                        needResponse: !withoutResponse,
                    },
                },
                timeout: GattTimeout,
                collector: this._resultCollector('write_characteristic_result', 'write characteristic', peripheralUuid, { service_uuid: svc, characteristic_uuid: chr }),
            });
        });
    }
    async broadcastWait(peripheralUuid, serviceUuid, characteristicUuid, broadcast) {
        throw this._unsupported('broadcast');
    }
    async notifyWait(peripheralUuid, serviceUuid, characteristicUuid, notify) {
        const svc = this._uuid(serviceUuid);
        const chr = this._uuid(characteristicUuid);
        await this._gattWait(peripheralUuid, async () => {
            // obnizOS needs CCCD handle which is found by descriptor discovery.
            if (!this._discoveredDescriptors[this._descriptorKey(peripheralUuid, svc, chr)]) {
                await this._discoverDescriptorsWait(peripheralUuid, svc, chr);
            }
            const key = notify
                ? 'register_notify_characteristic'
                : 'unregister_notify_characteristic';
            await this._requestWait({
                func: notify ? Func.registerNotify : Func.unregisterNotify,
                name: notify ? 'register notify' : 'unregister notify',
                address: peripheralUuid,
                json: {
                    [key]: {
                        address: peripheralUuid,
                        service_uuid: svc,
                        characteristic_uuid: chr,
                    },
                },
                timeout: GattTimeout,
                collector: this._resultCollector(key + '_result', notify ? 'register notify' : 'unregister notify', peripheralUuid, { service_uuid: svc, characteristic_uuid: chr }),
            });
        });
    }
    async discoverDescriptorsWait(peripheralUuid, serviceUuid, characteristicUuid) {
        const svc = this._uuid(serviceUuid);
        const chr = this._uuid(characteristicUuid);
        return await this._gattWait(peripheralUuid, () => this._discoverDescriptorsWait(peripheralUuid, svc, chr));
    }
    async readValueWait(peripheralUuid, serviceUuid, characteristicUuid, descriptorUuid) {
        const svc = this._uuid(serviceUuid);
        const chr = this._uuid(characteristicUuid);
        const desc = this._uuid(descriptorUuid);
        return await this._gattWait(peripheralUuid, async () => {
            const data = await this._requestWait({
                func: Func.readDescriptor,
                name: 'read descriptor',
                address: peripheralUuid,
                json: {
                    read_descriptor: {
                        address: peripheralUuid,
                        service_uuid: svc,
                        characteristic_uuid: chr,
                        descriptor_uuid: desc,
                    },
                },
                timeout: GattTimeout,
                collector: this._resultCollector('read_descriptor_result', 'read descriptor', peripheralUuid, {
                    service_uuid: svc,
                    characteristic_uuid: chr,
                    descriptor_uuid: desc,
                }, (v) => v.data || []),
            });
            return Buffer.from(data);
        });
    }
    async writeValueWait(peripheralUuid, serviceUuid, characteristicUuid, descriptorUuid, data) {
        const svc = this._uuid(serviceUuid);
        const chr = this._uuid(characteristicUuid);
        const desc = this._uuid(descriptorUuid);
        await this._gattWait(peripheralUuid, async () => {
            await this._requestWait({
                func: Func.writeDescriptor,
                name: 'write descriptor',
                address: peripheralUuid,
                json: {
                    write_descriptor: {
                        address: peripheralUuid,
                        service_uuid: svc,
                        characteristic_uuid: chr,
                        descriptor_uuid: desc,
                        data: Array.from(data),
                    },
                },
                timeout: GattTimeout,
                collector: this._resultCollector('write_descriptor_result', 'write descriptor', peripheralUuid, {
                    service_uuid: svc,
                    characteristic_uuid: chr,
                    descriptor_uuid: desc,
                }),
            });
        });
    }
    async readHandleWait(peripheralUuid, attHandle) {
        throw this._unsupported('reading by ATT handle');
    }
    async writeHandleWait(peripheralUuid, attHandle, data, withoutResponse) {
        throw this._unsupported('writing by ATT handle');
    }
    async isPairingFinishedWait(peripheralUuid) {
        return !!this._pairingState(peripheralUuid).keys;
    }
    async getPairingKeysWait(peripheralUuid) {
        return this._pairingState(peripheralUuid).keys;
    }
    /**
     * Encrypt the link, with the given keys or by pairing, and return the keys
     * to give as `keys` next time.
     */
    async pairingWait(peripheralUuid, options) {
        var _a, _b;
        const state = this._pairingState(peripheralUuid);
        state.options = Object.assign(Object.assign({}, state.options), (options || {}));
        if (state.keys) {
            (_b = (_a = state.options).onPairedCallback) === null || _b === void 0 ? void 0 : _b.call(_a, state.keys);
            return state.keys;
        }
        // One at a time. Callers that come meanwhile get the same result. It may
        // be a pairing that the peripheral started.
        if (!state.running) {
            this._runPairing(peripheralUuid, state, () => this._pairWait(peripheralUuid, state));
        }
        return await state.running;
    }
    setPairingOption(peripheralUuid, options) {
        this._pairingState(peripheralUuid).options = options || {};
    }
    _pairingState(peripheralUuid) {
        if (!this._connected[peripheralUuid]) {
            throw new ObnizError_1.ObnizBleUnknownPeripheralError(peripheralUuid);
        }
        if (!this._pairings[peripheralUuid]) {
            this._pairings[peripheralUuid] = {
                options: {},
                keys: null,
                running: null,
            };
        }
        return this._pairings[peripheralUuid];
    }
    _bondAddress(peripheralUuid) {
        const type = this._addresseTypes[peripheralUuid];
        return {
            address: peripheralUuid,
            address_type: type === 'random' || type === 'rpa_random' ? 'random' : 'public',
        };
    }
    _runPairing(peripheralUuid, state, task) {
        const running = this._gattWait(peripheralUuid, task);
        state.running = running;
        const finished = () => {
            if (state.running === running) {
                state.running = null;
            }
        };
        running.then(finished, finished);
        return running;
    }
    _setBondWait(peripheralUuid, keys) {
        const stored = this._parseKeys(keys);
        return this._requestWait({
            func: Func.bondSet,
            name: 'set bond',
            address: peripheralUuid,
            json: {
                set_bond: Object.assign(Object.assign({}, this._bondAddress(peripheralUuid)), { key_size: stored.keySize, authenticated: stored.authenticated, secure_connection: stored.secureConnection, ediv: stored.ediv, rand: stored.rand, ltk: stored.ltk }),
            },
            timeout: CommandTimeout,
            collector: this._statusCollector('set_bond_result', 'set bond', peripheralUuid, undefined, { 27: 'obnizOS holds the keys of 7 peripherals already' }),
        });
    }
    /**
     * Give the keys to obnizOS before connecting. A failure is not one of the
     * connection: pairingWait() gives them again and reports it.
     */
    async _importKeysWait(peripheralUuid, keys) {
        try {
            await this._setBondWait(peripheralUuid, keys);
            return true;
        }
        catch (e) {
            this.debug(`keys of ${peripheralUuid} were not given to obnizOS ${e}`);
            return false;
        }
    }
    _forgetKeys(peripheralUuid) {
        this._requestWait({
            func: Func.bondDelete,
            name: 'delete bond',
            address: peripheralUuid,
            json: { delete_bond: this._bondAddress(peripheralUuid) },
            timeout: CommandTimeout,
            collector: this._statusCollector('delete_bond_result', 'delete bond', peripheralUuid),
        }).catch((e) => {
            this.debug(`keys of ${peripheralUuid} were not deleted ${e}`);
        });
    }
    async _pairWait(peripheralUuid, state) {
        // obnizOS keeps a bond only as long as the connection, so the keys are
        // brought before the pairing and read back after it. Keys that it got
        // before connecting are not given again: it may have replaced them since.
        const keys = state.options.keys;
        if (keys && keys !== state.importedKeys) {
            await this._setBondWait(peripheralUuid, keys);
            state.importedKeys = keys;
        }
        const result = await this._requestWait({
            func: Func.pairing,
            name: 'pairing',
            address: peripheralUuid,
            json: {
                pairing: {
                    address: peripheralUuid,
                    // Stored keys the peer has lost end the connection (status 6 or
                    // 7): the application connects again and pairs without them, as
                    // it did with obnizOS 7.
                    io_capability: state.options.passkeyCallback ? 'keyboard' : 'none',
                },
            },
            timeout: PairingTimeout,
            collector: this._statusCollector('pairing_result', 'pairing', peripheralUuid, (value) => value, {
                6: 'the peripheral no longer has the stored keys. Connect again and pair without them',
                7: 'disconnected while pairing',
            }),
        });
        return await this._readKeysWait(peripheralUuid, state, result);
    }
    /**
     * Read the keys of a link that was just encrypted, and report them.
     * obnizOS may have paired again instead of using the given keys.
     */
    async _readKeysWait(peripheralUuid, state, result) {
        var _a, _b;
        // The peer may not bond. Then there is nothing to store.
        const bond = await this._requestWait({
            func: Func.bondGet,
            name: 'get bond',
            address: peripheralUuid,
            json: { get_bond: this._bondAddress(peripheralUuid) },
            timeout: CommandTimeout,
            collector: (key, value, done) => {
                if (key !== 'get_bond_result' || value.address !== peripheralUuid) {
                    return false;
                }
                done(null, value.result === 'success' && Array.isArray(value.ltk)
                    ? {
                        ltk: value.ltk,
                        ediv: value.ediv || 0,
                        rand: value.rand || [],
                        keySize: value.key_size || value.ltk.length,
                        authenticated: !!value.authenticated,
                        secureConnection: !!value.secure_connection,
                    }
                    : null);
                return true;
            },
        });
        const keys = this._formatKeys(bond || {
            ltk: [],
            ediv: 0,
            rand: [],
            keySize: result.key_size || 0,
            authenticated: !!result.authenticated,
            secureConnection: false,
        });
        state.keys = keys;
        (_b = (_a = state.options).onPairedCallback) === null || _b === void 0 ? void 0 : _b.call(_a, keys);
        return keys;
    }
    /**
     * Keys are kept in the container of the HCI bindings (protocol/central/smp.ts),
     * so keys stored with obnizOS 7 and earlier can be used and the other way around.
     * ltk, ediv and rand are in the byte order of the HCI commands.
     */
    _parseKeys(keys) {
        let parsed;
        try {
            parsed = JSON.parse(Buffer.from(keys, 'base64').toString('ascii'));
        }
        catch (e) {
            parsed = null;
        }
        const bytes = (value) => typeof value === 'string' && /^([0-9a-f]{2})*$/i.test(value)
            ? Array.from(Buffer.from(value, 'hex'))
            : [];
        const ltk = bytes(parsed === null || parsed === void 0 ? void 0 : parsed.ltk);
        const ediv = bytes(parsed === null || parsed === void 0 ? void 0 : parsed.ediv);
        const rand = bytes(parsed === null || parsed === void 0 ? void 0 : parsed.rand);
        if (ltk.length < 7 ||
            ltk.length > 16 ||
            ediv.length > 2 ||
            rand.length > 8) {
            throw new Error('invalid keys');
        }
        const fill = (value, length) => value.concat(new Array(length - value.length).fill(0));
        // Secure connections use neither ediv nor rand.
        const legacy = ediv.concat(rand).some((v) => v !== 0);
        return {
            ltk: fill(ltk, 16),
            ediv: (ediv[0] || 0) | ((ediv[1] || 0) << 8),
            rand: fill(rand, 8),
            keySize: Number.isInteger(parsed.keySize) &&
                parsed.keySize >= 7 &&
                parsed.keySize <= 16
                ? parsed.keySize
                : ltk.length,
            authenticated: parsed.authenticated === true,
            secureConnection: typeof parsed.sc === 'boolean' ? parsed.sc && !legacy : !legacy,
        };
    }
    _formatKeys(bond) {
        const keys = {
            stk: null,
            preq: null,
            pres: null,
            tk: null,
            r: null,
            pcnf: null,
            ltk: bond.ltk.length ? toHex(bond.ltk) : null,
            ediv: bond.ltk.length ? toHex([bond.ediv & 0xff, bond.ediv >> 8]) : null,
            rand: bond.ltk.length ? toHex(bond.rand) : null,
            keySize: bond.keySize,
            authenticated: bond.authenticated,
            sc: bond.secureConnection,
        };
        return Buffer.from(JSON.stringify(keys), 'ascii').toString('base64');
    }
    /** The peer shows a passkey that has to be typed in. */
    _onPasskeyRequest(value) {
        var _a;
        const uuid = value.address;
        const callback = (_a = this._pairings[uuid]) === null || _a === void 0 ? void 0 : _a.options.passkeyCallback;
        if (!this._connected[uuid] || value.action !== 'input' || !callback) {
            // Pairing fails on the device when nobody answers.
            this.debug(`passkey request of ${uuid} is not answered`);
            return;
        }
        Promise.resolve()
            .then(() => callback())
            .then((passkey) => {
            if (!this._connected[uuid]) {
                return;
            }
            return this._requestWait({
                func: Func.passkey,
                name: 'passkey',
                address: uuid,
                json: { passkey: { address: uuid, passkey } },
                timeout: CommandTimeout,
            });
        })
            .catch((e) => {
            this.debug(`passkey of ${uuid} was not sent ${e}`);
        });
    }
    /**
     * obnizOS reports every change of the encryption of a link. This one was
     * not asked for with pairingWait(): the peripheral asked for security.
     */
    _onUnsolicitedPairingResult(value) {
        var _a, _b;
        const uuid = value.address;
        const state = this._pairings[uuid];
        if (!state || !this._connected[uuid]) {
            return;
        }
        if (value.result !== 'success') {
            try {
                (_b = (_a = state.options).onPairingFailed) === null || _b === void 0 ? void 0 : _b.call(_a, new ObnizError_1.ObnizBleOperationFailedError('pairing', `failed on obnizOS (status=${value.status})`, uuid));
            }
            catch (e) {
                this.debug(`onPairingFailed of ${uuid} threw ${e}`);
            }
            return;
        }
        if (state.running) {
            // That pairing reads the keys.
            return;
        }
        this._runPairing(uuid, state, () => this._readKeysWait(uuid, state, value)).catch((e) => {
            this.debug(`keys of ${uuid} were not read ${e}`);
        });
    }
    /**
     * Called from ObnizBLE with "ble" object of received json.
     *
     * @return true if json.error was handled as a failure of a request.
     */
    notified(json) {
        let errorHandled = false;
        for (const key of Object.keys(json)) {
            const value = json[key];
            switch (key) {
                case 'scan_result':
                    this._onScanResult(value);
                    break;
                case 'scan_result_finish':
                    this._scanning = false;
                    break;
                case 'notify_characteristic':
                    this._onNotify(value);
                    break;
                case 'passkey_request':
                    this._onPasskeyRequest(value);
                    break;
                case 'pairing_result':
                    if (!this._offerToPending(key, value)) {
                        this._onUnsolicitedPairingResult(value);
                    }
                    break;
                case 'error':
                    errorHandled = this._onError(value);
                    break;
                case 'status_update': {
                    const consumed = this._offerToPending(key, value);
                    if (!consumed && value.status === 'disconnected') {
                        this._onDisconnected(value.address, new ObnizError_1.ObnizBleOperationFailedError('connection', 'disconnected', value.address));
                    }
                    break;
                }
                default:
                    this._offerToPending(key, value);
                    break;
            }
        }
        return errorHandled;
    }
    onDiscover(status, address, addressType, connectable, advertisement, rssi, primaryPhy, secondaryPhy) {
        if (this._scanServiceUuids === null) {
            // scan not started ?
            return;
        }
        let serviceUuids = advertisement.serviceUuids || [];
        const serviceData = advertisement.serviceData || [];
        let hasScanServiceUuids = this._scanServiceUuids.length === 0;
        if (!hasScanServiceUuids) {
            serviceUuids = serviceUuids.slice();
            for (const i in serviceData) {
                serviceUuids.push(serviceData[i].uuid);
            }
            for (const i in serviceUuids) {
                hasScanServiceUuids =
                    this._scanServiceUuids.indexOf(serviceUuids[i]) !== -1;
                if (hasScanServiceUuids) {
                    break;
                }
            }
        }
        if (hasScanServiceUuids) {
            const uuid = address.split(':').join('');
            this._addresseTypes[uuid] = addressType;
            this._connectable[uuid] = connectable;
            this._primaryPhys[uuid] = primaryPhy;
            this.emit('discover', uuid, address, addressType, connectable, advertisement, rssi, primaryPhy, secondaryPhy);
        }
    }
    _onScanResult(value) {
        const type = AdvEventType[value.ble_event_type];
        const extended = value.ble_event_type === 'extended_advertising' ? value.extended : null;
        if ((type === undefined && !extended) ||
            typeof value.address !== 'string') {
            return;
        }
        const isResponse = extended ? !!extended.scan_response : type === 0x04;
        if (!this._scanAccepting) {
            return;
        }
        if (!this._scanAllowDuplicates) {
            // obnizOS reports every packet it receives. Without duplicates BleScan expects
            // what an HCI controller reports: one advertisement and one scan response for
            // each advertiser. A repeated advertisement would otherwise be taken as proof
            // that the advertiser sends no scan response.
            const kind = isResponse ? 'response' : 'advertisement';
            const key = `${value.address}/${extended ? 'extended ' : ''}${kind}`;
            if (this._scanReported.has(key)) {
                return;
            }
            this._scanReported.add(key);
        }
        const eir = Buffer.from((isResponse ? value.scan_resp : value.adv_data) || []);
        const address = bleHelper_1.default.addColon(value.address);
        if (extended) {
            // As the event type of an HCI extended advertising report, so that it is
            // handled as the HCI-based bindings handled it.
            this._gap.onHciLeAdvertisingReport(0, (extended.connectable ? 0x01 : 0) |
                (extended.scannable ? 0x02 : 0) |
                (extended.directed ? 0x04 : 0) |
                (isResponse ? 0x08 : 0), address, value.address_type, eir, value.rssi, true, extended.primary_phy, extended.secondary_phy === 'none' ? 'noPhy' : extended.secondary_phy);
            return;
        }
        this._gap.onHciLeAdvertisingReport(0, type, address, value.address_type, eir, value.rssi, false, '1m', null);
    }
    _onNotify(value) {
        const uuid = value.address;
        if (!this._connected[uuid]) {
            return;
        }
        this.emit('notification', uuid, this._uuid(value.service_uuid), this._uuid(value.characteristic_uuid), Buffer.from(value.data || []), true, true);
    }
    _onError(value) {
        const func = value.function_code;
        const req = this._pending.find((e) => e.func === func && !e.confirmed);
        if (!req) {
            return false;
        }
        const error = new ObnizError_1.ObnizBleOperationFailedError(req.name, `rejected by obnizOS (error=${value.error_code}). ${req.address ? 'Check connection and discovered attributes.' : ''}`, req.address);
        rejections.add(error);
        this._settle(req, error);
        return true;
    }
    _onDisconnected(uuid, reason) {
        const wasConnected = this._connected[uuid];
        delete this._connected[uuid];
        delete this._signalings[uuid];
        delete this._pairings[uuid];
        for (const key of Object.keys(this._discoveredDescriptors)) {
            if (key.startsWith(uuid + '/')) {
                delete this._discoveredDescriptors[key];
            }
        }
        // fail all operations for this peripheral.
        for (const req of this._pending.slice()) {
            if (req.address === uuid && req.func !== Func.connect) {
                this._settle(req, reason);
            }
        }
        if (wasConnected) {
            this.emit('disconnect', uuid, reason);
        }
    }
    async _discoverDescriptorsWait(peripheralUuid, svc, chr) {
        const descriptors = await this._requestWait({
            func: Func.descriptors,
            name: 'descriptor discovery',
            address: peripheralUuid,
            json: {
                get_descriptors: {
                    address: peripheralUuid,
                    service_uuid: svc,
                    characteristic_uuid: chr,
                },
            },
            timeout: GattTimeout,
            collector: this._listCollector('get_descriptor_result', 'get_descriptor_result_finish', peripheralUuid, { service_uuid: svc, characteristic_uuid: chr }, (v) => this._uuid(v.descriptor_uuid)),
        });
        this._discoveredDescriptors[this._descriptorKey(peripheralUuid, svc, chr)] = true;
        return descriptors;
    }
    /**
     * Run GATT operation one by one per peripheral.
     * Responses from obnizOS are identified by address and uuids only.
     */
    _gattWait(peripheralUuid, task) {
        if (!this._connected[peripheralUuid]) {
            return Promise.reject(new ObnizError_1.ObnizBleUnknownPeripheralError(peripheralUuid));
        }
        const prev = this._queues[peripheralUuid] || Promise.resolve();
        const next = prev
            .catch(() => {
            // ignore previous error
        })
            .then(() => {
            if (!this._connected[peripheralUuid]) {
                throw new ObnizError_1.ObnizBleUnknownPeripheralError(peripheralUuid);
            }
            return task();
        });
        this._queues[peripheralUuid] = next;
        return next;
    }
    _requestWait(params) {
        return new Promise((resolve, reject) => {
            const req = {
                func: params.func,
                name: params.name,
                address: params.address,
                confirmed: false,
                collector: params.collector,
                resolve,
                reject,
            };
            req.timer = setTimeout(() => {
                req.timer = undefined;
                this._settle(req, new ObnizError_1.ObnizTimeoutError(`BLE ${params.name}${params.address ? ` (peripheral=${params.address})` : ''} timed out`));
            }, params.timeout);
            this._pending.push(req);
            this._obniz.send({ ble: params.json });
            // obnizOS processes commands in order and reports rejection immediately.
            // So when pong arrives without error, the command was accepted.
            this._fenceWait().then(() => {
                if (!this._pending.includes(req)) {
                    return;
                }
                req.confirmed = true;
                if (!req.collector) {
                    this._settle(req, null);
                }
            });
        });
    }
    _settle(req, error, result) {
        const index = this._pending.indexOf(req);
        if (index < 0) {
            return;
        }
        this._pending.splice(index, 1);
        if (req.timer) {
            clearTimeout(req.timer);
            req.timer = undefined;
        }
        if (error) {
            req.reject(error);
        }
        else {
            req.resolve(result);
        }
    }
    _offerToPending(key, value) {
        for (const req of this._pending.slice()) {
            if (!req.collector) {
                continue;
            }
            const consumed = req.collector(key, value, (error, result) => {
                this._settle(req, error, result);
            });
            if (consumed) {
                return true;
            }
        }
        return false;
    }
    _fenceWait() {
        const key = [0xb1, 0xe8];
        for (let i = 0; i < 10; i++) {
            key.push(Math.floor(Math.random() * 256));
        }
        return new Promise((resolve) => {
            const callback = (systemObj) => {
                const received = systemObj && systemObj.pong && systemObj.pong.key;
                if (!received) {
                    return;
                }
                for (let i = 0; i < key.length; i++) {
                    if (key[i] !== received[i]) {
                        return;
                    }
                }
                this._obniz.removePongObserver(callback);
                this._pongObservers = this._pongObservers.filter((e) => e !== callback);
                resolve();
            };
            this._pongObservers.push(callback);
            this._obniz.addPongObserver(callback);
            this._obniz.send({ system: { ping: { key } } });
        });
    }
    _matchUuids(value, expected) {
        for (const key of Object.keys(expected)) {
            if (this._uuid(value[key]) !== expected[key]) {
                return false;
            }
        }
        return true;
    }
    _listCollector(resultKey, finishKey, address, expected, map) {
        const results = [];
        return (key, value, done) => {
            if (key !== resultKey && key !== finishKey) {
                return false;
            }
            if (value.address !== address || !this._matchUuids(value, expected)) {
                return false;
            }
            if (key === finishKey) {
                done(null, results);
            }
            else {
                results.push(map(value));
            }
            return true;
        };
    }
    _resultCollector(resultKey, name, address, expected, map) {
        return (key, value, done) => {
            if (key !== resultKey) {
                return false;
            }
            if (value.address !== address || !this._matchUuids(value, expected)) {
                return false;
            }
            if (value.result === 'success') {
                done(null, map ? map(value) : undefined);
            }
            else {
                done(new ObnizError_1.ObnizBleOperationFailedError(name, 'failed on remote peripheral', address));
            }
            return true;
        };
    }
    /** For results that carry the status of obnizOS instead of attribute uuids. */
    _statusCollector(resultKey, name, address, map, reasons = {}) {
        return (key, value, done) => {
            if (key !== resultKey || value.address !== address) {
                return false;
            }
            if (value.result === 'success') {
                done(null, map ? map(value) : undefined);
            }
            else {
                done(new ObnizError_1.ObnizBleOperationFailedError(name, `${reasons[value.status] || 'failed on obnizOS'} (status=${value.status})`, address));
            }
            return true;
        };
    }
    _descriptorKey(address, svc, chr) {
        return `${address}/${svc}/${chr}`;
    }
    /**
     * normalize uuid. 16bit uuid is 4 chars, 128bit uuid is 32 chars without hyphen.
     */
    _uuid(uuid) {
        if (typeof uuid !== 'string') {
            return '';
        }
        let str = bleHelper_1.default.uuidFilter(uuid);
        if (str.length < 4) {
            str = ('0000' + str).slice(-4);
        }
        return str;
    }
    _unsupported(operation) {
        return new ObnizError_1.ObnizBleUnsupportedOperationError(operation, this._obniz.firmware_ver || 'unknown');
    }
    debug(text) {
        this.debugHandler(`${text}`);
    }
}
exports.NimbleBindings = NimbleBindings;
