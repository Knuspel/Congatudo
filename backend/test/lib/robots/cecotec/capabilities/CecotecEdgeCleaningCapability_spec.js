const CecotecEdgeCleaningCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecEdgeCleaningCapability");
const sinon = require("sinon");
require("should");

describe("CecotecEdgeCleaningCapability", function () {
    const createCapability = function (cleanEdgesDirect) {
        const congatudoRobot = {
            robot: cleanEdgesDirect === undefined ? undefined : {
                cleanEdgesDirect: cleanEdgesDirect,
            },
            edgeCleaningActive: false,
        };

        return {
            capability: new CecotecEdgeCleaningCapability({
                robot: congatudoRobot,
            }),
            congatudoRobot: congatudoRobot,
        };
    };

    it("Should start native edge cleaning", async function () {
        const cleanEdgesDirect = sinon.stub().resolves();
        const { capability, congatudoRobot } = createCapability(cleanEdgesDirect);

        await capability.start();

        cleanEdgesDirect.calledOnce.should.be.true();
        congatudoRobot.edgeCleaningActive.should.be.true();
    });

    it("Should expose whole-house edge cleaning properties", function () {
        createCapability(sinon.stub().resolves()).capability.getProperties().should.deepEqual({
            wholeHouse: true,
            segmentSelection: false,
        });
    });

    it("Should fail if no robot is connected", async function () {
        let error;

        try {
            await createCapability(undefined).capability.start();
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
