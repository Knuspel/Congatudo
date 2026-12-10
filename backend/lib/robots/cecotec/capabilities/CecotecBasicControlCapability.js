const BasicControlCapability = require("../../../core/capabilities/BasicControlCapability");
const Logger = require("../../../Logger");
const { DEVICE_CAPABILITY, DeviceMode } = require("@congatudo/core");

const CTRL_VALUE = {
    STOP: 0,
    START: 1,
    PAUSE: 2,
};

/**
 * @extends BasicControlCapability<import("../CecotecCongaRobot")>
 */
module.exports = class CecotecBasicControlCapability extends BasicControlCapability {
    async start() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        if (
            this.robot.edgeCleaningActive ||
            this.robot.robot.device.mode?.value === DeviceMode.VALUE.EDGE
        ) {
            await this.robot.robot.sendRecv("DEVICE_BORDER_CLEAN_REQ", "DEVICE_BORDER_CLEAN_RSP", {
                ctrlValue: CTRL_VALUE.START,
            });
            this.robot.edgeCleaningActive = true;
            return;
        }

        this.robot.edgeCleaningActive = false;
        await this.robot.robot.start();
    }

    async stop() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        const robot = this.robot.robot;
        const mode = robot.device.mode?.value;
        const map = robot.device.map;

        /*
            Use the mode-specific stop command where available.
            The generic auto-clean stop does not stop zone, mop or spot tasks reliably.
         */
        if (mode === DeviceMode.VALUE.EDGE || this.robot.edgeCleaningActive) {
            await robot.sendRecv("DEVICE_BORDER_CLEAN_REQ", "DEVICE_BORDER_CLEAN_RSP", {
                ctrlValue: CTRL_VALUE.STOP,
            });
        } else if (mode === DeviceMode.VALUE.ZONE) {
            await robot.sendRecv("DEVICE_AREA_CLEAN_REQ", "DEVICE_AREA_CLEAN_RSP", {
                ctrlValue: CTRL_VALUE.STOP,
            });
        } else if (mode === DeviceMode.VALUE.MOP) {
            await robot.sendRecv("DEVICE_MOP_FLOOR_CLEAN_REQ", "DEVICE_MOP_FLOOR_CLEAN_RSP", {
                ctrlValue: CTRL_VALUE.STOP,
            });
        } else if (mode === DeviceMode.VALUE.SPOT && map?.currentSpot) {
            await robot.sendRecv("DEVICE_MAPID_SET_NAVIGATION_REQ", "DEVICE_MAPID_SET_NAVIGATION_RSP", {
                mapHeadId: map.id.value,
                poseX: map.currentSpot.x,
                poseY: map.currentSpot.y,
                posePhi: map.currentSpot.phi,
                ctrlValue: CTRL_VALUE.STOP,
            });
        } else {
            await robot.sendRecv("DEVICE_AUTO_CLEAN_REQ", "DEVICE_AUTO_CLEAN_RSP", {
                ctrlValue: CTRL_VALUE.STOP,
                cleanType: 2,
            });
        }

        /*
            The old implementation also rewrote the cleaning plan with all rooms enabled here.
            That made a stop permanently discard the selected rooms/plan, so we only refresh the map now.
         */
        this.robot.edgeCleaningActive = false;

        if (
            map &&
            robot.device.system?.supports(DEVICE_CAPABILITY.MAP_PLANS)
        ) {
            try {
                await robot.updateMap();
            } catch (e) {
                // The stop itself succeeded. A failed map refresh should not turn it into an API error.
                Logger.warn("Error while refreshing map after stop", e);
            }
        }
    }

    async pause() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        if (
            this.robot.edgeCleaningActive ||
            this.robot.robot.device.mode?.value === DeviceMode.VALUE.EDGE
        ) {
            await this.robot.robot.sendRecv("DEVICE_BORDER_CLEAN_REQ", "DEVICE_BORDER_CLEAN_RSP", {
                ctrlValue: CTRL_VALUE.PAUSE,
            });
            return;
        }

        await this.robot.robot.pause();
    }

    async home() {
        if (!this.robot.robot) {
            throw new Error("There is no robot connected to server");
        }

        await this.robot.robot.home();
    }
};
