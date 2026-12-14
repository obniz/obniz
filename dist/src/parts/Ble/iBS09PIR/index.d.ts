/**
 * @packageDocumentation
 * @module Parts.iBS09PIR
 */
import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS08 } from '../utils/abstracts/iBS';
export interface iBS09PIROptions {
}
/**
 * advertisement data from iBS09PIR
 *
 * iBS09PIRからのadvertisementデータ
 */
export interface iBS09PIR_Data {
    /** battery 電源電圧 (Unit 単位: 0.01 V) */
    battery: number;
    /** PIR sensor responded or not 人感センサが反応したかどうか */
    event: boolean;
    /** PIR sensor responded count 人感センサが反応した回数 (16bit) */
    event_count: number;
}
/** iBS09PIR management class iBS09PIRを管理するクラス */
export default class iBS09PIR extends BaseiBS08<iBS09PIR_Data> {
    static readonly PartsName = "iBS09PIR";
    static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS09PIR_Data>;
    protected readonly staticClass: typeof iBS09PIR;
}
