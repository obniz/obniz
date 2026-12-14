"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08T
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08T management class iBS08Tを管理するクラス */
class iBS08T extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08T;
    }
}
exports.default = iBS08T;
iBS08T.PartsName = 'iBS08T';
iBS08T.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, temperature: iBS_1.BaseiBS.Config.temperature, humidity: Object.assign(Object.assign({}, iBS_1.BaseiBS.Config.humidity), { type: 'unsignedNumLE', multiple: 0.1, round: 1 }), illuminance: iBS_1.BaseiBS.Config.illuminance }, iBS_1.BaseiBS08.getUniqueData(8, 0x45));
