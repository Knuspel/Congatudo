const LinuxWifiScanCapability = require("../../common/linuxCapabilities/LinuxWifiScanCapability");
const NotImplementedError = require("../../../core/NotImplementedError");

/**
 * @extends LinuxWifiScanCapability<import("../CecotecCongaRobot")>
 */
class CecotecWifiScanCapability extends LinuxWifiScanCapability {
    async scan() {
        if (this.robot.config.get("embedded") !== true) {
            throw new NotImplementedError("Wi-Fi scanning only works on the robot itself");
        }

        return super.scan();
    }
}

module.exports = CecotecWifiScanCapability;
