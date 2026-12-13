/**
 * @packageDocumentation
 * @module Parts.iBS08T
 */
/* eslint rulesdir/non-ascii: 0 */

import { ObnizBleBeaconStruct } from '../../../obniz/ObnizPartsBleAbstract';
import { BaseiBS, BaseiBS08 } from '../utils/abstracts/iBS';

export interface iBS08TOptions {}

/**
 * advertisement data from iBS08T
 *
 * iBS08Tからのadvertisementデータ
 */
export interface iBS08T_Data {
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
  /** relative humidity 湿度 (Unit 単位: 0.1 %RH) */
  humidity: number;
  /** illuminance 照度 (Unit 単位: 1 lx) */
  illuminance: number;
}

/** iBS08T management class iBS08Tを管理するクラス */
export default class iBS08T extends BaseiBS08<iBS08T_Data> {
  public static readonly PartsName = 'iBS08T';

  public static readonly BeaconDataStruct: ObnizBleBeaconStruct<iBS08T_Data> = {
    battery: BaseiBS.Config.battery,
    button: BaseiBS.Config.button,
    temperature: BaseiBS.Config.temperature,
    humidity: {
      ...BaseiBS.Config.humidity,
      type: 'unsignedNumLE',
      multiple: 0.1,
      round: 1,
    },
    illuminance: BaseiBS.Config.illuminance,
    ...BaseiBS08.getUniqueData(8, 0x45),
  };

  protected readonly staticClass = iBS08T;
}
