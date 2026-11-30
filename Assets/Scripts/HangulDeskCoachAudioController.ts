// HangulDeskCoachAudioController
// Owns: the two SFX (button click, success chime) and their child AudioComponents.
// Expects: Assets/GeneratedSFX/ButtonClick.wav and Chime.wav to exist (requireAsset).
// Must not: call into sibling components, subscribe to their events, or wire scene UI.

const CHIME_TRACK = requireAsset("../GeneratedSFX/Chime.wav") as AudioTrackAsset;
const CLICK_TRACK = requireAsset("../GeneratedSFX/ButtonClick.wav") as AudioTrackAsset;

@component
export class HangulDeskCoachAudioController extends BaseScriptComponent {
    @input @widget(new SliderWidget(0, 1, 0.01)) clickVolume: number = 0.5;
    @input @widget(new SliderWidget(0, 1, 0.01)) chimeVolume: number = 0.8;

    private clickAudio: AudioComponent | null = null;
    private chimeAudio: AudioComponent | null = null;

    onAwake(): void {
        this.clickAudio = this.makeAudio("ClickAudio", CLICK_TRACK, this.clickVolume);
        this.chimeAudio = this.makeAudio("ChimeAudio", CHIME_TRACK, this.chimeVolume);
    }

    playClick(): void {
        const audio = this.clickAudio;
        if (!audio || !audio.audioTrack) return;
        try {
            audio.volume = this.clickVolume;
            if (audio.isPlaying()) audio.stop(false);
            audio.play(1);
        } catch (e) {
            print("[HangulDeskCoachAudioController] playClick failed: " + e);
        }
    }

    playChime(): boolean {
        const audio = this.chimeAudio;
        if (!audio || !audio.audioTrack) return false;
        try {
            audio.volume = this.chimeVolume;
            audio.play(1);
            return true;
        } catch (e) {
            print("[HangulDeskCoachAudioController] playChime failed: " + e);
            return false;
        }
    }

    private makeAudio(name: string, track: AudioTrackAsset, volume: number): AudioComponent | null {
        if (!track) {
            print("[HangulDeskCoachAudioController] missing audio track for " + name);
            return null;
        }
        const obj = global.scene.createSceneObject(name);
        obj.setParent(this.getSceneObject());
        const audio = obj.createComponent("Component.AudioComponent") as AudioComponent;
        audio.audioTrack = track;
        audio.volume = volume;
        try {
            audio.playbackMode = Audio.PlaybackMode.LowLatency;
        } catch (e) {
            print("[HangulDeskCoachAudioController] LowLatency unsupported here: " + e);
        }
        return audio;
    }
}
