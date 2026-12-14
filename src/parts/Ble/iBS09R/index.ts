/**
 * @packageDocumentation
 * @module Parts.iBS09R
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS09ROptions {}

/**
 * advertisement data from iBS09R
 *
 * iBS09Rからのadvertisementデータ
 */
export interface iBS09R_Data {
  /** battery 電源電圧 (Unit 単位: 0.01 V) */
  battery: number;
  /**
   * button state ボタンの状態
   *
   * true: pressed 押された状態 / false: not pressed 押されていない状態
   */
  button: boolean;
  /** distance measured by ToF sensor ToFセンサで測定した距離 (Unit 単位: 1 mm) */
  distance: number;
}

/** iBS09R management class iBS09Rを管理するクラス */
export default class iBS09R extends BaseiBS08<iBS09R_Data> {
  public static readonly PartsName = 'iBS09R';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS09R_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    distance: {
      index: 7,
      length: 2,
      type: 'unsignedNumLE',
    },
    ...BaseiBS08.getUniqueData(9, 0x42),
  };

  protected readonly staticClass = iBS09R;
}
