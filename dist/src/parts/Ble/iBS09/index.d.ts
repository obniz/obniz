/**
 * @packageDocumentation
 * @module Parts.iBS09
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS09Options {
}
/**
 * advertisement data from iBS09
 *
 * iBS09からのadvertisementデータ
 */
export interface iBS09_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
}
/** iBS09 management class iBS09を管理するクラス */
export default class iBS09 extends BaseiBS08<iBS09_Data> {
    static readonly PartsName = "iBS09";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS09_Data>;
    protected readonly staticClass: typeof iBS09;
}
