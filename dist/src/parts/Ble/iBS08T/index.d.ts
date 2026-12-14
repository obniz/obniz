/**
 * @packageDocumentation
 * @module Parts.iBS08T
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS08TOptions {
}
/**
 * advertisement data from iBS08T
 *
 * iBS08Tからのadvertisementデータ
 */
export interface iBS08T_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /**
     * button state ボタンの状態
     *
     * true: pressed 押された状態 / false: not pressed 押されていない状態
     */
    button: boolean;
    /** temperature 温度 (Unit 単位: 0.01 degC) */
    temperature: number;
    /** relative humidity 湿度 (Unit 単位: 0.1 %RH) */
    humidity: number;
    /** illuminance 照度 (Unit 単位: 1 lx) */
    illuminance: number;
}
/** iBS08T management class iBS08Tを管理するクラス */
export default class iBS08T extends BaseiBS08<iBS08T_Data> {
    static readonly PartsName = "iBS08T";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08T_Data>;
    protected readonly staticClass: typeof iBS08T;
}
