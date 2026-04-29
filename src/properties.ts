import { Properties, getFixedTranslation } from "mo-sdk";

const t = getFixedTranslation(null, "interaction-lab-audio-playback");

const properties = new Properties();

properties.addBool("showControls", t("Show Controls"));
properties.setDefault("showControls", true);

properties.addText("waveformColor", t("Waveform Color"));
properties.setDefault("waveformColor", "rgb(0, 255, 0)");

properties.addText("backgroundColor", t("Background Color"));
properties.setDefault("backgroundColor", "#000000");

export default properties;