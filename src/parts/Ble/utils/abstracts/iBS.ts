/**
 * @packageDocumentation
 * @module Parts.iBS
 */
/* eslint rulesdir/non-ascii: 0 */

import {
  ObnizBleBeaconStructCheck,
  ObnizBleBeaconStructNormal,
  ObnizPartsBle,
} from '../../../../obniz/ObnizPartsBleAbstract';

const magic = {
  1: [0x80, 0xbc],
  1.1: [0x81, 0xbc],
  2: [0x82, 0xbc],
  3: [0x83, 0xbc],
  4: [0x83, 0xbc],
  5: [0x83, 0xbc],
  8: [0x88, 0xbc],
  9: [0x88, 0xbc],
};

// battery:       [9, 11, false, 0.01]
// button:        [11, 0b0001]
// moving:        [11, 0b0010]
// hall_sensor:   [11, 0b0100]
// reed:          [11, 0b0100]
// event:         [11, 0b0100]
// fall:          [11, 0b1000]
// input_trigger: [11, 0x40]
// accel:         [11, 29, true, 1] 6*3 ???
// temperature:   [12, 14, true, 0.01]
// humidity:      [14, 16, true, 1]

type PresetConfigName =
  | 'battery'
  | 'button'
  | 'moving'
  | 'event'
  | 'proximity'
  | 'pir'
  | 'input_trigger'
  | 'fall'
  | 'acceleration'
  | 'temperature'
  | 'humidity'
  | 'voltage'
  | 'current'
  | 'flood'
  | 'triggered'
  | 'triggered_count'
  | 'count'
  | 'user'
  | 'illuminance';

/** abstract class common to the iBS series iBSシリーズ共通の抽象クラス */
export abstract class BaseiBS<S> extends ObnizPartsBle<S> {
  public static readonly AvailableBleMode = 'Beacon';

  public static readonly BeaconDataLength: number = 0x12;

  public static readonly CompanyID = [0x0d, 0x00];

  protected static getUniqueData(
    series: keyof typeof magic,
    subtype: number,
    addLength?: number,
    scanResponse?: boolean
  ): { [key in 'magic' | 'subtype']: ObnizBleBeaconStructCheck } {
    return {
      magic: {
        index: 0,
        length: 2,
        type: 'check',
        data: magic[series],
        scanResponse,
      },
      subtype: {
        index: 11 + (addLength ?? 0),
        type: 'check',
        data: subtype,
        scanResponse,
      },
    };
  }

  public static readonly Config: {
    [key in PresetConfigName]: ObnizBleBeaconStructNormal<unknown, never>;
  } = {
    battery: {
      index: 2,
      length: 2,
      type: 'unsignedNumLE',
      multiple: 0.01,
      round: 2,
    },
    button: {
      index: 4,
      type: 'bool0001',
    },
    moving: {
      index: 4,
      type: 'bool0010',
    },
    /** HallSensor / Reed / Event */
    event: {
      index: 4,
      type: 'bool0100',
    },
    pir: {
      index: 4,
      type: 'bool00010000',
    },
    proximity: {
      index: 4,
      type: 'bool00100000',
    },
    input_trigger: {
      index: 4,
      type: 'bool01000000',
    },
    fall: {
      index: 4,
      type: 'bool1000',
    },
    acceleration: {
      index: 4,
      length: 18,
      type: 'xyz',
    },
    temperature: {
      index: 5,
      length: 2,
      type: 'numLE',
      multiple: 0.01,
      round: 2,
    },
    humidity: {
      index: 7,
      length: 2,
      type: 'numLE',
    },
    flood: {
      index: 4,
      type: 'bool01000000',
    },
    voltage: {
      index: 7,
      length: 2,
      multiple: 0.001,
      type: 'numLE',
    },
    current: {
      index: 7,
      length: 2,
      multiple: 0.000001,
      type: 'numLE',
    },
    triggered: {
      index: 4,
      type: 'bool01000000',
    },
    triggered_count: {
      index: 7,
      length: 2,
      type: 'unsignedNumLE',
    },
    count: {
      index: 7,
      length: 2,
      type: 'unsignedNumLE',
    },
    user: {
      index: 9,
      length: 2,
      type: 'unsignedNumLE',
    },
    /** only for iBS08 / iBS09 (long payload) */
    illuminance: {
      index: 9,
      length: 2,
      type: 'unsignedNumLE',
    },
  };
}

/** abstract class for iBS iBS01のための抽象クラス */
export abstract class BaseiBS01<S> extends BaseiBS<S> {
  public static readonly CompanyID = [0x59, 0x00];
}

/**
 * abstract class for iBS08 / iBS09 (long payload, beacon code 0xBC88)
 *
 * iBS08 / iBS09 (長いペイロード、ビーコンコード 0xBC88) のための抽象クラス
 */
export abstract class BaseiBS08<S> extends BaseiBS<S> {
  public static readonly BeaconDataLength: number = 0x1a;

  public static readonly CompanyID = [0x2c, 0x08];

  protected static getUniqueData(
    series: keyof typeof magic,
    subtype: number,
    addLength = 8,
    scanResponse?: boolean
  ): { [key in 'magic' | 'subtype']: ObnizBleBeaconStructCheck } {
    return super.getUniqueData(series, subtype, addLength, scanResponse);
  }
}

export default BaseiBS;
