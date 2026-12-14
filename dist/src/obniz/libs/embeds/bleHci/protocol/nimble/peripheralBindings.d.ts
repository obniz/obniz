/**
 * @packageDocumentation
 *
 * @ignore
 */
/// <reference types="node" />
/// <reference types="node" />
import EventEmitter from 'eventemitter3';
import { ObnizBLE } from '../../ble';
import { BleService } from '../../bleService';
/**
 * Device-hosted GATT server on obnizOS 8.0.0 and later.
 *
 * @ignore
 */
export declare class NimblePeripheralBindings extends EventEmitter<'stateChange' | 'accept' | 'mtuChange' | 'disconnect'> {
    private _ble;
    private _pending?;
    private _queue;
    private _generation;
    private _services?;
    private _configuration?;
    constructor(_ble: ObnizBLE);
    _reset(): void;
    notified(events: Record<string, any>): void;
    startAdvertisingWithEIRDataWait(advertisementData: Buffer, scanData: Buffer): Promise<void>;
    stopAdvertisingWait(): Promise<void>;
    setServices(services: BleService[]): void;
    writeCharacteristicWait(service: string, characteristic: string, data: number[]): Promise<void>;
    writeDescriptorWait(service: string, characteristic: string, descriptor: string, data: number[]): Promise<void>;
    readDescriptorWait(service: string, characteristic: string, descriptor: string): Promise<number[]>;
    notifyCharacteristic(service: string, characteristic: string): void;
    private _checkUuid;
    private _checkValue;
    private _serialize;
    private _request;
    setExtendedAdvertisingParametersWait(...args: any[]): Promise<any>;
    setExtendedAdvertisingDataWait(...args: any[]): Promise<any>;
    setExtendedAdvertisingScanResponseDataWait(...args: any[]): Promise<any>;
    startExtendedAdvertisingWait(...args: any[]): Promise<any>;
    stopExtendedAdvertisingWait(...args: any[]): Promise<any>;
    private _unsupported;
}
