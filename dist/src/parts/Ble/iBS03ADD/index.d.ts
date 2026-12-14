/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS } from '../utils/abstracts/iBS';
export interface iBS03ADDOptions {
}
/**
 * advertisement data from iBS03ADD
 *
 * iBS03ADDからのadvertisementデータ
 */
export interface iBS03ADD_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /** Event Triggered. true: When Low Detect*/
    event: boolean;
    /** Event Triggered Count.0 to 50VDC VinL: < 0.5V VinH: > 2.4V*/
    event_count: number;
}
/** iBS03ADD management class iBS03ADDを管理するクラス */
export default class iBS03ADD extends BaseiBS<iBS03ADD_Data> {
    static readonly PartsName = "iBS03ADD";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03ADD_Data>;
    protected readonly staticClass: typeof iBS03ADD;
}
