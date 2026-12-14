/**
 * @packageDocumentation
 * @module Parts.iBS03F
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS } from '../utils/abstracts/iBS';

export interface iBS03FOptions {}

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
  public static readonly PartsName = 'iBS03F';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03F_Data> = {
    battery: BaseiBS.Config.battery,
    flood: BaseiBS.Config.flood,
    triggered_count: BaseiBS.Config.triggered_count,
    ...BaseiBS.getUniqueData(3, 0x1b),
  };

  protected readonly staticClass = iBS03F;
}
