"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08TP
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08TP management class iBS08TPを管理するクラス */
class iBS08TP extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08TP;
    }
}
exports.default = iBS08TP;
iBS08TP.PartsName = 'iBS08TP';
iBS08TP.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, temperature: iBS_1.BaseiBS.Config.temperature, probe_temperature: Object.assign(Object.assign({}, iBS_1.BaseiBS.Config.temperature), { index: 7 }) }, iBS_1.BaseiBS08.getUniqueData(8, 0x49));
