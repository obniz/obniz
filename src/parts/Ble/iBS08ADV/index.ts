/**
 * @packageDocumentation
 * @module Parts.iBS08ADV
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS08ADVOptions {}

/**
 * advertisement data from iBS08ADV
 *
 * iBS08ADVからのadvertisementデータ
 */
export interface iBS08ADV_Data {
  /** battery 電源電圧 (Unit 単位: 0.01 V) */
  battery: number;
  /**
   * button state ボタンの状態
   *
   * true: pressed 押された状態 / false: not pressed 押されていない状態
   */
  button: boolean;
  /** input voltage 入力電圧 (Unit 単位: 0.001 V) */
  voltage: number;
}

/** iBS08ADV management class iBS08ADVを管理するクラス */
export default class iBS08ADV extends BaseiBS08<iBS08ADV_Data> {
  public static readonly PartsName = 'iBS08ADV';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08ADV_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    voltage: {
      ...BaseiBS.Config.voltage,
      type: 'unsignedNumLE',
    },
    ...BaseiBS08.getUniqueData(8, 0x51),
  };

  protected readonly staticClass = iBS08ADV;
}
