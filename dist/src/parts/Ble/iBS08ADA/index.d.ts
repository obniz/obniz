/**
 * @packageDocumentation
 * @module Parts.iBS08ADA
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS08ADAOptions {
}
/**
 * advertisement data from iBS08ADA
 *
 * iBS08ADAからのadvertisementデータ
 */
export interface iBS08ADA_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
    /** input current 入力電流 (Unit 単位: 0.000001 A) */
    current: number;
}
/** iBS08ADA management class iBS08ADAを管理するクラス */
export default class iBS08ADA extends BaseiBS08<iBS08ADA_Data> {
    static readonly PartsName = "iBS08ADA";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08ADA_Data>;
    protected readonly staticClass: typeof iBS08ADA;
}
