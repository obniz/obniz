"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BleDescriptor = void 0;
const bleLocalValueAttributeAbstract_1 = require("./bleLocalValueAttributeAbstract");
const bleHelper_1 = require("./bleHelper");
/**
 * @category Use as Peripheral
 */
class BleDescriptor extends bleLocalValueAttributeAbstract_1.BleLocalValueAttributeAbstract {
    constructor(obj) {
        super(obj);
        // Checked when the service is installed on obnizOS 8.0.0 and later.
        // Earlier versions never looked at it.
        this.permissions = Array.isArray(obj.permissions)
            ? obj.permissions.slice()
            : obj.permissions;
    }
    get parentName() {
        return 'characteristic';
    }
    /**
     * @ignore
     * @param param
     */
    addPermission(param) {
        const permissions = (0, bleHelper_1.descriptorPermissions)(this.permissions);
        this.permissions = (0, bleHelper_1.descriptorPermissions)([...permissions, param]);
    }
    /**
     * @ignore
     * @param param
     */
    removePermission(param) {
        this.permissions = (0, bleHelper_1.descriptorPermissions)(this.permissions).filter((p) => p !== param);
    }
    toJSON() {
        const obj = super.toJSON();
        if (this.permissions !== undefined) {
            obj.permissions = this.permissions;
        }
        return obj;
    }
}
exports.BleDescriptor = BleDescriptor;
