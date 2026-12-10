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

    it("Should wait long enough for slow Conga Wi-Fi scans", function () {
        const capability = createCapability(true);

        capability.scanTimeout.should.equal(15000);
        capability.scanHardTimeout.should.equal(30000);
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
