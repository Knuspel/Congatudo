/*
 * Based on the work by @godiak:
 * https://github.com/godiak/Congatudo/tree/cecotec-conga-cleaning-improvements
 */

const EdgeCleaningCapability = require("../../../core/capabilities/EdgeCleaningCapability");

module.exports = class CecotecEdgeCleaningCapability extends EdgeCleaningCapability {
    async start() {
        if (!this.robot.robot) {
            throw new TypeError("There is no robot connected to server");
        }

        if (typeof this.robot.robot.cleanEdgesDirect !== "function") {
            throw new TypeError("Agnoc cleanEdgesDirect() is not available");
        }

        await this.robot.robot.cleanEdgesDirect();

        // The firmware mode update can lag behind the start acknowledgement.
        this.robot.edgeCleaningActive = true;
    }

    getProperties() {
        return {
            wholeHouse: true,
            segmentSelection: false
        };
    }
};
