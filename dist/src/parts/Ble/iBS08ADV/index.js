"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08ADV
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08ADV management class iBS08ADVを管理するクラス */
class iBS08ADV extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08ADV;
    }
}
exports.default = iBS08ADV;
iBS08ADV.PartsName = 'iBS08ADV';
iBS08ADV.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, voltage: Object.assign(Object.assign({}, iBS_1.BaseiBS.Config.voltage), { type: 'unsignedNumLE' }) }, iBS_1.BaseiBS08.getUniqueData(8, 0x51));
