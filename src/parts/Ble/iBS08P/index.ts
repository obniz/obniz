/**
 * @packageDocumentation
 * @module Parts.iBS08P
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS08POptions {}

/**
 * advertisement data from iBS08P
 *
 * iBS08Pからのadvertisementデータ
 */
export interface iBS08P_Data {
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
  /** temperature of the probe プローブの温度 (Unit 単位: 0.01 degC) */
  probe_temperature: number;
}

/** iBS08P management class iBS08Pを管理するクラス */
export default class iBS08P extends BaseiBS08<iBS08P_Data> {
  public static readonly PartsName = 'iBS08P';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08P_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    temperature: BaseiBS.Config.temperature,
    probe_temperature: {
      ...BaseiBS.Config.temperature,
      index: 7,
    },
    ...BaseiBS08.getUniqueData(8, 0x4b),
  };

  protected readonly staticClass = iBS08P;
}
