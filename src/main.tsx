import { PlaybackPlugin, type PluginViewProps } from "mo-sdk";
import { AudioView } from "./components/AudioView";
import { AudioPreview } from "./components/AudioPreview";
import properties from "./properties";

export default class AudioPlayback extends PlaybackPlugin {

    getView(props: PluginViewProps) {
        return <AudioView {...props} />;
    }
    
    getPreview() {
        return <AudioPreview />;
    }

    validExtensions() {
        return ["wav", "mp3", "ogg"];
    }

    validateCaptureDescriptor(descriptor: Record<string, unknown> | null): boolean {
        if (!descriptor) return false;

        const isAudioType = descriptor.type === "audio";
        const isAudioFormat = descriptor.format === "wav";

        const creators = descriptor.creators;
        const hasAudioCreator = Array.isArray(creators) && 
            creators.some((c: unknown) => typeof c === 'string' && c.toLowerCase().includes("audio"));

        return isAudioType || isAudioFormat || hasAudioCreator;
    }
}

export { properties };