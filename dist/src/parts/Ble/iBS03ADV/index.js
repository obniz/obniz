"use strict";
/**
 * @packageDocumentation
 * @module Parts.ZDV
 */
/* eslint rulesdir/non-ascii: 0 */
Object.defineProperty(exports, "__esModule", { value: true });
const iBS_1 = require("../utils/abstracts/iBS");
/** iBS03ADV management class iBS03ADVを管理するクラス */
class iBS03ADV extends iBS_1.BaseiBS {
    constructor() {
        super(...arguments);
        this.staticClass = iBS03ADV;
    }
}
exports.default = iBS03ADV;
iBS03ADV.PartsName = 'iBS03ADV';
iBS03ADV.BeaconDataStruct = Object.assign({ battery: iBS_1.BaseiBS.Config.battery, voltage: iBS_1.BaseiBS01.Config.voltage }, iBS_1.BaseiBS.getUniqueData(3, 0x24));
