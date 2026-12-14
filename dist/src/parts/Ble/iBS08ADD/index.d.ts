/**
 * @packageDocumentation
 * @module Parts.iBS08ADD
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS08ADDOptions {
}
/**
 * advertisement data from iBS08ADD
 *
 * iBS08ADDからのadvertisementデータ
 */
export interface iBS08ADD_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
    /** digital input triggered or not デジタル入力が反応したかどうか */
    event: boolean;
    /** digital input triggered count デジタル入力が反応した回数 (16bit) */
    event_count: number;
}
/** iBS08ADD management class iBS08ADDを管理するクラス */
export default class iBS08ADD extends BaseiBS08<iBS08ADD_Data> {
    static readonly PartsName = "iBS08ADD";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08ADD_Data>;
    protected readonly staticClass: typeof iBS08ADD;
}
