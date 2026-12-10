const CecotecWifiScanCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecWifiScanCapability");
const sinon = require("sinon");
const WifiScanCapability = require("../../../../../lib/core/capabilities/WifiScanCapability");
require("should");

describe("CecotecWifiScanCapability", function () {
    const createCapability = function (embedded) {
        return new CecotecWifiScanCapability({
            robot: {
                config: {
                    get: sinon.stub().returns(embedded),
                },
            },
            networkInterface: "wlan0",
        });
    };

    it("Should be exposed as a WifiScanCapability", function () {
        createCapability(true).getType().should.equal(WifiScanCapability.TYPE);
    });

    it("Should refuse to scan when not running on the robot", async function () {
        const capability = createCapability(false);
        let error;

        try {
            await capability.scan();
        } catch (e) {
            error = e;
        }

        error.should.be.instanceof(Error);
        error.message.should.containEql("robot itself");
    });
});
