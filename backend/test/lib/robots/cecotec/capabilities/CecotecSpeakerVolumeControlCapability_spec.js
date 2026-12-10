const CecotecSpeakerVolumeControlCapability = require("../../../../../lib/robots/cecotec/capabilities/CecotecSpeakerVolumeControlCapability");
const sinon = require("sinon");
require("should");

describe("CecotecSpeakerVolumeControlCapability", function () {
    const createCapability = function (voice) {
        const setVoice = sinon.stub().resolves();

        return {
            capability: new CecotecSpeakerVolumeControlCapability({
                robot: {
                    robot: {
                        device: {
                            config: voice === undefined ? undefined : { voice: voice },
                        },
                        setVoice: setVoice,
                    },
                },
            }),
            setVoice: setVoice,
        };
    };

    it("Should preserve a muted voice setting when changing the volume", async function () {
        const { capability, setVoice } = createCapability({
            isEnabled: false,
            volume: 20,
        });

        await capability.setVolume(80);

        setVoice.calledOnce.should.be.true();
        setVoice.firstCall.args[0].isEnabled.should.be.false();
        setVoice.firstCall.args[0].volume.should.equal(80);
    });

    it("Should keep voice enabled when it was already enabled", async function () {
        const { capability, setVoice } = createCapability({
            isEnabled: true,
            volume: 20,
        });

        await capability.setVolume(80);

        setVoice.firstCall.args[0].isEnabled.should.be.true();
        setVoice.firstCall.args[0].volume.should.equal(80);
    });

    it("Should enable voice when no previous setting is known", async function () {
        const { capability, setVoice } = createCapability(undefined);

        await capability.setVolume(80);

        setVoice.firstCall.args[0].isEnabled.should.be.true();
        setVoice.firstCall.args[0].volume.should.equal(80);
    });
});
