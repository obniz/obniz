/**
 * @packageDocumentation
 * @module Parts.iBS08Q
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS08QOptions {}

/**
 * advertisement data from iBS08Q
 *
 * iBS08Qからのadvertisementデータ
 */
export interface iBS08Q_Data {
  /** battery 電源電圧 (Unit 単位: 0.01 V) */
  battery: number;
  /**
   * button state ボタンの状態
   *
   * true: pressed 押された状態 / false: not pressed 押されていない状態
   */
  button: boolean;
  /** proximity switch triggered or not 近接スイッチが反応したかどうか */
  event: boolean;
  /** proximity switch triggered count 近接スイッチが反応した回数 (16bit) */
  event_count: number;
}

/** iBS08Q management class iBS08Qを管理するクラス */
export default class iBS08Q extends BaseiBS08<iBS08Q_Data> {
  public static readonly PartsName = 'iBS08Q';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08Q_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    event: BaseiBS.Config.triggered,
    event_count: BaseiBS.Config.triggered_count,
    ...BaseiBS08.getUniqueData(8, 0x4e),
  };

  protected readonly staticClass = iBS08Q;
}
