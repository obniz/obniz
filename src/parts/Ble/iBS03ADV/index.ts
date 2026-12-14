/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS01 } from '../utils/abstracts/iBS';

export interface iBS03ADVOptions {}

/**
 * advertisement data from iBS03ADV
 *
 * iBS03ADVからのadvertisementデータ
 */
export interface iBS03ADV_Data {
  /** battery 電源電圧 (Unit 単位: 0.01 V) */
  battery: number;

  /** 1mv単位(Max Range: 0~24000mV. Recommended 0 to 24000 mVDC). 10.8mV Step */
  voltage: number;
}

/** iBS03ADV management class iBS03ADVを管理するクラス */
export default class iBS03ADV extends BaseiBS<iBS03ADV_Data> {
  public static readonly PartsName = 'iBS03ADV';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS03ADV_Data> = {
    battery: BaseiBS.Config.battery,
    voltage: BaseiBS01.Config.voltage,
    ...BaseiBS.getUniqueData(3, 0x24),
  };

  protected readonly staticClass = iBS03ADV;
}
