"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS09R
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS09R management class iBS09Rを管理するクラス */
class iBS09R extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS09R;
    }
}
exports.default = iBS09R;
iBS09R.PartsName = 'iBS09R';
iBS09R.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, distance: {
        index: 7,
        length: 2,
        type: 'unsignedNumLE',
    } }, iBS_1.BaseiBS08.getUniqueData(9, 0x42));
