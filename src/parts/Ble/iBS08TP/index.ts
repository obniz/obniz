/**
 * @packageDocumentation
 * @module Parts.iBS08TP
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS08TPOptions {}

/**
 * advertisement data from iBS08TP
 *
 * iBS08TPからのadvertisementデータ
 */
export interface iBS08TP_Data {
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

/** iBS08TP management class iBS08TPを管理するクラス */
export default class iBS08TP extends BaseiBS08<iBS08TP_Data> {
  public static readonly PartsName = 'iBS08TP';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08TP_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    temperature: BaseiBS.Config.temperature,
    probe_temperature: {
      ...BaseiBS.Config.temperature,
      index: 7,
    },
    ...BaseiBS08.getUniqueData(8, 0x49),
  };

  protected readonly staticClass = iBS08TP;
}
