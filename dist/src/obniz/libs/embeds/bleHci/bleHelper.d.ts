/// <reference types="node" />
/// <reference types="node" />
/**
 * @packageDocumentation
 * @ignore
 */
import { BleDeviceAddress, UUID } from './bleTypes';
/** Validate access before exposing a local characteristic. */
export declare const gattPermissionBits: (properties: string[], permissions?: string[]) => number;
/**
 * Access of the peer to a local descriptor. Peers can only read it unless
 * told otherwise, as on obnizOS 7.
 */
export declare const descriptorPermissions: (permissions?: string[]) => string[];
export declare class BleHelper {
    uuidFilter(uuid: string | UUID): UUID;
    deviceAddressFilter(uuid: string | BleDeviceAddress): BleDeviceAddress;
    toCamelCase(str: string): string;
    toSnakeCase(str: string): string;
    buffer2reversedHex(buf: Buffer, sepalator?: string): string;
    hex2reversedBuffer(address: string, sepalator?: string): Buffer;
    reverseHexString(str: string, separator?: string): string;
    addColon(str: BleDeviceAddress): string;
}
declare const _default: BleHelper;
export default _default;
