/*
 * Edge-cleaning capability based on the work by @godiak:
 * https://github.com/godiak/Congatudo/tree/cecotec-conga-cleaning-improvements
 */

const Capability = require("./Capability");
const NotImplementedError = require("../NotImplementedError");

class EdgeCleaningCapability extends Capability {
    async start() {
        throw new NotImplementedError();
    }

    getProperties() {
        return {
            wholeHouse: true,
            segmentSelection: false
        };
    }

    getType() {
        return EdgeCleaningCapability.TYPE;
    }
}

EdgeCleaningCapability.TYPE = "EdgeCleaningCapability";

module.exports = EdgeCleaningCapability;
