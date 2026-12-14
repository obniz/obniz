/**
 * @packageDocumentation
 * @module Parts.iBS08F
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS08FOptions {
}
/**
 * advertisement data from iBS08F
 *
 * iBS08Fからのadvertisementデータ
 */
export interface iBS08F_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
    /** flood detected or not 漏水を検知したかどうか */
    flood: boolean;
    /** flood detected count 漏水を検知した回数 (16bit) */
    triggered_count: number;
}
/** iBS08F management class iBS08Fを管理するクラス */
export default class iBS08F extends BaseiBS08<iBS08F_Data> {
    static readonly PartsName = "iBS08F";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08F_Data>;
    protected readonly staticClass: typeof iBS08F;
}
