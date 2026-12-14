/**
 * @packageDocumentation
 * @module Parts.iBS09IR
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS09IROptions {
}
/**
 * advertisement data from iBS09IR
 *
 * iBS09IRからのadvertisementデータ
 */
export interface iBS09IR_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
    /** IR proximity sensor responded or not 赤外線近接センサが反応したかどうか */
    event: boolean;
    /** IR proximity sensor responded count 赤外線近接センサが反応した回数 (16bit) */
    event_count: number;
}
/** iBS09IR management class iBS09IRを管理するクラス */
export default class iBS09IR extends BaseiBS08<iBS09IR_Data> {
    static readonly PartsName = "iBS09IR";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS09IR_Data>;
    protected readonly staticClass: typeof iBS09IR;
}
