"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08F
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08F management class iBS08Fを管理するクラス */
class iBS08F extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08F;
    }
}
exports.default = iBS08F;
iBS08F.PartsName = 'iBS08F';
iBS08F.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, flood: iBS_1.BaseiBS.Config.flood, triggered_count: iBS_1.BaseiBS.Config.triggered_count }, iBS_1.BaseiBS08.getUniqueData(8, 0x4d));
