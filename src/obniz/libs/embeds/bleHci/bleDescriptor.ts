/**
 * @packageDocumentation
 * @module ObnizCore.Components.Ble.Hci
 */
import { BleCharacteristic } from './bleCharacteristic';
import { BleLocalValueAttributeAbstract } from './bleLocalValueAttributeAbstract';
import { descriptorPermissions } from './bleHelper';
import { BleDescriptorDefine } from './bleTypes';

/**
 * @category Use as Peripheral
 */
export class BleDescriptor extends BleLocalValueAttributeAbstract<
  BleCharacteristic,
  null
> {
  /**
   * Characteristic instance
   */
  public characteristic!: BleCharacteristic;

  /**
   * What the connected central may do with the descriptor. Default: read only.
   *
   * @ignore
   */
  public permissions?: BleDescriptorDefine['permissions'];

  constructor(obj: BleDescriptorDefine) {
    super(obj);

    // Checked when the service is installed on obnizOS 8.0.0 and later.
    // Earlier versions never looked at it.
    this.permissions = Array.isArray(obj.permissions)
      ? obj.permissions.slice()
      : obj.permissions;
  }

  get parentName() {
    return 'characteristic' as const;
  }

  /**
   * @ignore
   * @param param
   */
  public addPermission(param: 'read' | 'write') {
    const permissions = descriptorPermissions(this.permissions);
    this.permissions = descriptorPermissions([...permissions, param]) as (
      | 'read'
      | 'write'
    )[];
  }

  /**
   * @ignore
   * @param param
   */
  public removePermission(param: 'read' | 'write') {
    this.permissions = descriptorPermissions(this.permissions).filter(
      (p) => p !== param
    ) as ('read' | 'write')[];
  }

  public toJSON() {
    const obj: any = super.toJSON();

    if (this.permissions !== undefined) {
      obj.permissions = this.permissions;
    }
    return obj;
  }
}
