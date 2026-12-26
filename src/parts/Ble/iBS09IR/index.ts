/**
 * @packageDocumentation
 * @module Parts.iBS09IR
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS09IROptions {}

/**
 * advertisement data from iBS09IR
 *
 * iBS09IRからのadvertisementデータ
 */
export interface iBS09IR_Data {
  /** battery 電源電圧 (Unit 単位: 0.01 V) */
  battery: number;
  /**
   * button state ボタンの状態
   *
   * true: pressed 押された状態 / false: not pressed 押されていない状態
   */
  button: boolean;
  /** IR proximity sensor responded or not 赤外線近接センサが反応したかどうか */
  event: boolean;
  /** IR proximity sensor responded count 赤外線近接センサが反応した回数 (16bit) */
  event_count: number;
}

/** iBS09IR management class iBS09IRを管理するクラス */
export default class iBS09IR extends BaseiBS08<iBS09IR_Data> {
  public static readonly PartsName = 'iBS09IR';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS09IR_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    event: BaseiBS.Config.proximity,
    event_count: BaseiBS.Config.triggered_count,
    ...BaseiBS08.getUniqueData(9, 0x47),
  };

  protected readonly staticClass = iBS09IR;
}
