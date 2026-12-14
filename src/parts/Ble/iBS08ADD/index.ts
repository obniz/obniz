/**
 * @packageDocumentation
 * @module Parts.iBS08ADD
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS08ADDOptions {}

/**
 * advertisement data from iBS08ADD
 *
 * iBS08ADDからのadvertisementデータ
 */
export interface iBS08ADD_Data {
  /** battery 電源電圧 (Unit 単位: 0.01 V) */
  battery: number;
  /**
   * button state ボタンの状態
   *
   * true: pressed 押された状態 / false: not pressed 押されていない状態
   */
  button: boolean;
  /** digital input triggered or not デジタル入力が反応したかどうか */
  event: boolean;
  /** digital input triggered count デジタル入力が反応した回数 (16bit) */
  event_count: number;
}

/** iBS08ADD management class iBS08ADDを管理するクラス */
export default class iBS08ADD extends BaseiBS08<iBS08ADD_Data> {
  public static readonly PartsName = 'iBS08ADD';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08ADD_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    event: BaseiBS.Config.triggered,
    event_count: BaseiBS.Config.triggered_count,
    ...BaseiBS08.getUniqueData(8, 0x52),
  };

  protected readonly staticClass = iBS08ADD;
}
