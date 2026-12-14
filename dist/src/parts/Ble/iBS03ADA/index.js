"use strict";
/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS03ADA management class iBS03ADAを管理するクラス */
class iBS03ADA extends iBS_1.BaseiBS {
    constructor() {
        super(...arguments);
        this.staticClass = iBS03ADA;
    }
}
exports.default = iBS03ADA;
iBS03ADA.PartsName = 'iBS03ADA';
iBS03ADA.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, current: iBS_1.BaseiBS01.Config.current }, iBS_1.BaseiBS.getUniqueData(3, 0x26));
