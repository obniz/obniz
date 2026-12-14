"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08P
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08P management class iBS08Pを管理するクラス */
class iBS08P extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08P;
    }
}
exports.default = iBS08P;
iBS08P.PartsName = 'iBS08P';
iBS08P.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, temperature: iBS_1.BaseiBS.Config.temperature, probe_temperature: Object.assign(Object.assign({}, iBS_1.BaseiBS.Config.temperature), { index: 7 }) }, iBS_1.BaseiBS08.getUniqueData(8, 0x4b));
