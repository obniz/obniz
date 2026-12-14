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
/// <reference types="node" />
/// <reference types="node" />
import EventEmitter from 'eventemitter3';
import { ObnizDevice } from '../../../../../ObnizDevice';
import { BleDeviceAddress, BleDeviceAddressType, UUID } from '../../bleTypes';
import { SmpEncryptOptions } from '../central/smp';
declare type NimbleBindingsEventType = 'discover' | 'disconnect' | 'stateChange' | 'notification' | 'handleNotify' | 'updatePhy';
/**
 * Advertisements that obnizOS reports while scanning. Without any, all are reported.
 *
 * @ignore
 */
export declare type NimbleScanFilter = {
    address: BleDeviceAddress;
} | {
    data: number[];
};
/**
 * @ignore
 */
export declare class NimbleBindings extends EventEmitter<NimbleBindingsEventType> {
    _connectable: {
        [key: string]: boolean;
    };
    _signalings: Record<string, {
        connectionParameterUpdateAccept: boolean;
    }>;
    private _obniz;
    private _gap;
    private _addresseTypes;
    private _connected;
    private _discoveredDescriptors;
    private _scanServiceUuids;
    private _scanning;
    private _scanAllowDuplicates;
    private _scanReported;
    private _scanAccepting;
    private _scanStopping;
    private _scanFilters;
    private _scanStartLevel;
    private _primaryPhys;
    private _pairings;
    private _connectPairingOptions;
    private _pending;
    private _queues;
    private _connectQueue;
    private _pongObservers;
    constructor(obniz: ObnizDevice);
    debugHandler: any;
    /**
     * @ignore
     * @private
     */
    _reset(): void;
    /**
     * Initialize BLE on obnizOS. It throws when the device rejected (ex: BLE is used by Lua)
     */
    initWait(): Promise<void>;
    resetWait(): Promise<void>;
    addPeripheralData(uuid: BleDeviceAddress, addressType: BleDeviceAddressType): void;
    startScanningWait(serviceUuids: UUID[], allowDuplicates: boolean, activeScan: boolean, duration?: number | null, phys?: {
        usePhy1m?: boolean;
        usePhyCoded?: boolean;
    }): Promise<void>;
    /**
     * Advertisements to report in the scans started from now on. obnizOS drops
     * the others, which saves the traffic of a crowded place.
     * Too many filters or a pattern that cannot occur in an advertisement
     * turn the filtering on the device off.
     */
    setScanFilters(filters?: NimbleScanFilter[] | null): void;
    startExtendedScanningWait(serviceUuids: UUID[], allowDuplicates: boolean, activeScan: boolean, usePhy1m: boolean, usePhyCoded: boolean, duration?: number | null): Promise<void>;
    stopScanningWait(): Promise<void>;
    stopExtendedScanningWait(): Promise<void>;
    connectWait(peripheralUuid: BleDeviceAddress, mtu: number | null, onConnectCallback?: any, phys?: {
        phy_coded?: boolean;
        phy_1m?: boolean;
    }): Promise<number>;
    /**
     * Pairing options of the next connection to the peripheral. With them
     * obnizOS can serve a peripheral that asks for security right after it
     * was connected: it has the stored keys and knows that a passkey can be entered.
     */
    setConnectPairingOption(peripheralUuid: BleDeviceAddress, options?: SmpEncryptOptions | null): void;
    connectExtendedWait(peripheralUuid: BleDeviceAddress, mtu: number | null, onConnectCallback?: any, usePhy1m?: boolean, usePhy2m?: boolean, usePhyCoded?: boolean): Promise<number>;
    disconnect(peripheralUuid: BleDeviceAddress): void;
    updateRssiWait(peripheralUuid: UUID): Promise<number>;
    setDefaultPhyWait(usePhy1m: boolean, usePhy2m: boolean, usePhyCoded: boolean): Promise<void>;
    readPhyWait(address: string): Promise<any>;
    setPhyWait(address: string, usePhy1m: boolean, usePhy2m: boolean, usePhyCoded: boolean, useCodedModeS8: boolean, useCodedModeS2: boolean): Promise<void>;
    discoverServicesWait(peripheralUuid: BleDeviceAddress, uuids?: UUID[]): Promise<UUID[]>;
    discoverIncludedServicesWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, serviceUuids: UUID[]): Promise<UUID[]>;
    discoverCharacteristicsWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuids?: UUID[]): Promise<{
        uuid: UUID;
        properties: string[];
    }[]>;
    readWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID): Promise<Buffer>;
    writeWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID, data: Buffer, withoutResponse: boolean): Promise<void>;
    broadcastWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID, broadcast: boolean): Promise<void>;
    notifyWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID, notify: boolean): Promise<void>;
    discoverDescriptorsWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID): Promise<UUID[]>;
    readValueWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID, descriptorUuid: UUID): Promise<Buffer>;
    writeValueWait(peripheralUuid: BleDeviceAddress, serviceUuid: UUID, characteristicUuid: UUID, descriptorUuid: UUID, data: Buffer): Promise<void>;
    readHandleWait(peripheralUuid: BleDeviceAddress, attHandle: number): Promise<Buffer>;
    writeHandleWait(peripheralUuid: BleDeviceAddress, attHandle: number, data: Buffer, withoutResponse: boolean): Promise<void>;
    isPairingFinishedWait(peripheralUuid: BleDeviceAddress): Promise<boolean>;
    getPairingKeysWait(peripheralUuid: BleDeviceAddress): Promise<string | null>;
    /**
     * Encrypt the link, with the given keys or by pairing, and return the keys
     * to give as `keys` next time.
     */
    pairingWait(peripheralUuid: BleDeviceAddress, options?: SmpEncryptOptions): Promise<string>;
    setPairingOption(peripheralUuid: BleDeviceAddress, options: SmpEncryptOptions): void;
    private _pairingState;
    private _bondAddress;
    private _runPairing;
    private _setBondWait;
    /**
     * Give the keys to obnizOS before connecting. A failure is not one of the
     * connection: pairingWait() gives them again and reports it.
     */
    private _importKeysWait;
    private _forgetKeys;
    private _pairWait;
    /**
     * Read the keys of a link that was just encrypted, and report them.
     * obnizOS may have paired again instead of using the given keys.
     */
    private _readKeysWait;
    /**
     * Keys are kept in the container of the HCI bindings (protocol/central/smp.ts),
     * so keys stored with obnizOS 7 and earlier can be used and the other way around.
     * ltk, ediv and rand are in the byte order of the HCI commands.
     */
    private _parseKeys;
    private _formatKeys;
    /** The peer shows a passkey that has to be typed in. */
    private _onPasskeyRequest;
    /**
     * obnizOS reports every change of the encryption of a link. This one was
     * not asked for with pairingWait(): the peripheral asked for security.
     */
    private _onUnsolicitedPairingResult;
    /**
     * Called from ObnizBLE with "ble" object of received json.
     *
     * @return true if json.error was handled as a failure of a request.
     */
    notified(json: any): boolean;
    protected onDiscover(status: any, address: any, addressType: any, connectable: any, advertisement: any, rssi: number, primaryPhy: any, secondaryPhy: any): void;
    private _onScanResult;
    private _onNotify;
    private _onError;
    private _onDisconnected;
    private _discoverDescriptorsWait;
    /**
     * Run GATT operation one by one per peripheral.
     * Responses from obnizOS are identified by address and uuids only.
     */
    private _gattWait;
    private _requestWait;
    private _settle;
    private _offerToPending;
    private _fenceWait;
    private _matchUuids;
    private _listCollector;
    private _resultCollector;
    /** For results that carry the status of obnizOS instead of attribute uuids. */
    private _statusCollector;
    private _descriptorKey;
    /**
     * normalize uuid. 16bit uuid is 4 chars, 128bit uuid is 32 chars without hyphen.
     */
    private _uuid;
    private _unsupported;
    private debug;
}
export {};
