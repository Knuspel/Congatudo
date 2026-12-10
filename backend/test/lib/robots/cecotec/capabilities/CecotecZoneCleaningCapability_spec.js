const CecotecZoneCleaningCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecZoneCleaningCapability");
const should = require("should");
const sinon = require("sinon");

describe("CecotecZoneCleaningCapability", function () {
    const zone = {
        points: {
            pA: {x: 10, y: 10},
            pB: {x: 20, y: 10},
            pC: {x: 20, y: 20},
            pD: {x: 10, y: 20},
        },
    };

    const createCapability = function (cleanAreas) {
        return new CecotecZoneCleaningCapability({
            robot: {
                robot: {
                    device: {
                        map: {
                            size: {x: 800, y: 800},
                            toCoordinate: (pixel) => pixel,
                        },
                    },
                    cleanAreas: cleanAreas,
                },
            },
        });
    };

    it("Should repeat the area list for zone iterations", async function () {
        const cleanAreas = sinon.stub().resolves();
        const capability = createCapability(cleanAreas);

        await capability.start({zones: [zone], iterations: 2});

        cleanAreas.calledOnce.should.be.true();
        cleanAreas.firstCall.args[0].should.have.length(2);
    });

    it("Should retry a zone-mode transition failure once", async function () {
        const cleanAreas = sinon.stub();
        cleanAreas.onFirstCall().rejects(new Error("Unable to change robot mode to zone"));
        cleanAreas.onSecondCall().resolves();
        const capability = createCapability(cleanAreas);

        await capability.start({zones: [zone], iterations: 1});

        cleanAreas.calledTwice.should.be.true();
    });

    it("Should not retry other zone cleaning errors", async function () {
        const cleanAreas = sinon.stub().rejects(new Error("firmware error"));
        const capability = createCapability(cleanAreas);
        let error;

        try {
            await capability.start({zones: [zone], iterations: 1});
        } catch (e) {
            error = e;
        }

        should.exist(error);
        cleanAreas.calledOnce.should.be.true();
    });
});
