"use strict";
/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS03ADD management class iBS03ADDを管理するクラス */
class iBS03ADD extends iBS_1.BaseiBS {
    constructor() {
        super(...arguments);
        this.staticClass = iBS03ADD;
    }
}
exports.default = iBS03ADD;
iBS03ADD.PartsName = 'iBS03ADD';
iBS03ADD.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, event: iBS_1.BaseiBS01.Config.triggered, event_count: iBS_1.BaseiBS01.Config.triggered_count }, iBS_1.BaseiBS.getUniqueData(3, 0x25));
