const CecotecEdgeCleaningCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecEdgeCleaningCapability");
const sinon = require("sinon");
require("should");

describe("CecotecEdgeCleaningCapability", function () {
    const createCapability = function (cleanEdgesDirect) {
        return new CecotecEdgeCleaningCapability({
            robot: {
                robot: cleanEdgesDirect === undefined ? undefined : {
                    cleanEdgesDirect: cleanEdgesDirect,
                },
            },
        });
    };

    it("Should start native edge cleaning", async function () {
        const cleanEdgesDirect = sinon.stub().resolves();
        const capability = createCapability(cleanEdgesDirect);

        await capability.start();

        cleanEdgesDirect.calledOnce.should.be.true();
    });

    it("Should expose whole-house edge cleaning properties", function () {
        createCapability(sinon.stub().resolves()).getProperties().should.deepEqual({
            wholeHouse: true,
            segmentSelection: false,
        });
    });

    it("Should fail if no robot is connected", async function () {
        let error;

        try {
            await createCapability(undefined).start();
        } catch (e) {
            error = e;
        }

        error.should.be.instanceof(Error);
    });

    it("Should fail if the protocol library does not support edge cleaning", async function () {
        const capability = new CecotecEdgeCleaningCapability({
            robot: {
                robot: {},
            },
        });
        let error;

        try {
            await capability.start();
        } catch (e) {
            error = e;
        }

        error.should.be.instanceof(Error);
    });
});
