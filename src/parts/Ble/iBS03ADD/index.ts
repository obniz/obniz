/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS01 } from '../utils/abstracts/iBS';

export interface iBS03ADDOptions {}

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
  public static readonly PartsName = 'iBS03ADD';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03ADD_Data> = {
    battery: BaseiBS.Config.battery,
    event: BaseiBS01.Config.triggered,
    event_count: BaseiBS01.Config.triggered_count,
    ...BaseiBS.getUniqueData(3, 0x25),
  };

  protected readonly staticClass = iBS03ADD;
}
