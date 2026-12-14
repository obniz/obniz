/**
 * @packageDocumentation
 * @module Parts.iBS03F
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS } from '../utils/abstracts/iBS';
export interface iBS03FOptions {
}
/**
 * advertisement data from iBS03F
 *
 * iBS03Fからのadvertisementデータ
 */
export interface iBS03F_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /** 漏水検知なら1*/
    flood: boolean;
    /** 16bit(rounded)のイベントカウンタ */
    triggered_count: number;
}
/** iBS03F management class iBS03Fを管理するクラス */
export default class iBS03F extends BaseiBS<iBS03F_Data> {
    static readonly PartsName = "iBS03F";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03F_Data>;
    protected readonly staticClass: typeof iBS03F;
}
