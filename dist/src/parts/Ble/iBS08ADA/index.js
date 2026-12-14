"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08ADA
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08ADA management class iBS08ADAを管理するクラス */
class iBS08ADA extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08ADA;
    }
}
exports.default = iBS08ADA;
iBS08ADA.PartsName = 'iBS08ADA';
iBS08ADA.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, current: Object.assign(Object.assign({}, iBS_1.BaseiBS.Config.current), { type: 'unsignedNumLE' }) }, iBS_1.BaseiBS08.getUniqueData(8, 0x53));
