/**
 * @packageDocumentation
 * @module Parts.iBS09R
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS09ROptions {
}
/**
 * advertisement data from iBS09R
 *
 * iBS09Rからのadvertisementデータ
 */
export interface iBS09R_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
    /** distance measured by ToF sensor ToFセンサで測定した距離 (Unit 単位: 1 mm) */
    distance: number;
}
/** iBS09R management class iBS09Rを管理するクラス */
export default class iBS09R extends BaseiBS08<iBS09R_Data> {
    static readonly PartsName = "iBS09R";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS09R_Data>;
    protected readonly staticClass: typeof iBS09R;
}
