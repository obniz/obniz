/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS } from '../utils/abstracts/iBS';
export interface iBS03ADAOptions {
}
/**
 * advertisement data from iBS03ADA
 *
 * iBS03ADAからのadvertisementデータ
 */
export interface iBS03ADA_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /** Range: 0~23.278mA. 0.001mA resolution, 1% accuracy */
    current: number;
}
/** iBS03ADA management class iBS03ADAを管理するクラス */
export default class iBS03ADA extends BaseiBS<iBS03ADA_Data> {
    static readonly PartsName = "iBS03ADA";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03ADA_Data>;
    protected readonly staticClass: typeof iBS03ADA;
}
