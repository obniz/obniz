/**
 * @packageDocumentation
 * @module ObnizCore.Components.Ble.Hci
 */
import { BleCharacteristic } from './bleCharacteristic';
import { BleLocalValueAttributeAbstract } from './bleLocalValueAttributeAbstract';
import { BleDescriptorDefine } from './bleTypes';
/**
 * @category Use as Peripheral
 */
export declare class BleDescriptor extends BleLocalValueAttributeAbstract<BleCharacteristic, null> {
    /**
     * Characteristic instance
     */
    characteristic: BleCharacteristic;
    /**
     * What the connected central may do with the descriptor. Default: read only.
     *
     * @ignore
     */
    permissions?: BleDescriptorDefine['permissions'];
    constructor(obj: BleDescriptorDefine);
    get parentName(): "characteristic";
    /**
     * @ignore
     * @param param
     */
    addPermission(param: 'read' | 'write'): void;
    /**
     * @ignore
     * @param param
     */
    removePermission(param: 'read' | 'write'): void;
    toJSON(): any;
}
