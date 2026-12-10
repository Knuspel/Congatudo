const LinuxWifiScanCapability = require("../../common/linuxCapabilities/LinuxWifiScanCapability");
const NotImplementedError = require("../../../core/NotImplementedError");

/**
 * @extends LinuxWifiScanCapability<import("../CecotecCongaRobot")>
 */
class CecotecWifiScanCapability extends LinuxWifiScanCapability {
    /**
     * @param {object} options
     * @param {import("../CecotecCongaRobot")} options.robot
     * @param {string} options.networkInterface
     * @param {number} [options.scanTimeout]
     * @param {number} [options.scanHardTimeout]
     */
    constructor(options) {
        super({
            ...options,
            scanTimeout: options.scanTimeout ?? 15000,
            scanHardTimeout: options.scanHardTimeout ?? 30000,
        });
    }

    async scan() {
        if (this.robot.config.get("embedded") !== true) {
            throw new NotImplementedError("Wi-Fi scanning only works on the robot itself");
        }

        return super.scan();
    }
}

module.exports = CecotecWifiScanCapability;
