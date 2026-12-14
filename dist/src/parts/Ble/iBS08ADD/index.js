"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS08ADD
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS08ADD management class iBS08ADDを管理するクラス */
class iBS08ADD extends iBS_1.BaseiBS08 {
    constructor() {
        super(...arguments);
        this.staticClass = iBS08ADD;
    }
}
exports.default = iBS08ADD;
iBS08ADD.PartsName = 'iBS08ADD';
iBS08ADD.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, button: iBS_1.BaseiBS.Config.button, event: iBS_1.BaseiBS.Config.triggered, event_count: iBS_1.BaseiBS.Config.triggered_count }, iBS_1.BaseiBS08.getUniqueData(8, 0x52));
