/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS01 } from '../utils/abstracts/iBS';

export interface iBS03ADAOptions {}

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
  public static readonly PartsName = 'iBS03ADA';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03ADA_Data> = {
    battery: BaseiBS.Config.battery,
    current: BaseiBS01.Config.current,
    ...BaseiBS.getUniqueData(3, 0x26),
  };

  protected readonly staticClass = iBS03ADA;
}
