"use strict";
/**
 * @packageDocumentation
 * @module Parts.iBS03F
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS03F management class iBS03Fを管理するクラス */
class iBS03F extends iBS_1.BaseiBS {
    constructor() {
        super(...arguments);
        this.staticClass = iBS03F;
    }
}
exports.default = iBS03F;
iBS03F.PartsName = 'iBS03F';
iBS03F.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, flood: iBS_1.BaseiBS.Config.flood, triggered_count: iBS_1.BaseiBS.Config.triggered_count }, iBS_1.BaseiBS.getUniqueData(3, 0x1b));
