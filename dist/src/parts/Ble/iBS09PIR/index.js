"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS09PIR
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS09PIR management class iBS09PIRを管理するクラス */
class iBS09PIR extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS09PIR;
    }
}
exports.default = iBS09PIR;
iBS09PIR.PartsName = 'iBS09PIR';
iBS09PIR.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, event: iBS_1.BaseiBS.Config.pir, event_count: iBS_1.BaseiBS.Config.triggered_count }, iBS_1.BaseiBS08.getUniqueData(9, 0x44));
