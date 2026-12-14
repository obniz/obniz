"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS09
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS09 management class iBS09を管理するクラス */
class iBS09 extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS09;
    }
}
exports.default = iBS09;
iBS09.PartsName = 'iBS09';
iBS09.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button }, iBS_1.BaseiBS08.getUniqueData(9, 0x54));
