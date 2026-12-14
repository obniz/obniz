"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS09IR
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS09IR management class iBS09IRを管理するクラス */
class iBS09IR extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS09IR;
    }
}
exports.default = iBS09IR;
iBS09IR.PartsName = 'iBS09IR';
iBS09IR.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, event: iBS_1.BaseiBS.Config.proximity, event_count: iBS_1.BaseiBS.Config.triggered_count }, iBS_1.BaseiBS08.getUniqueData(9, 0x47));
