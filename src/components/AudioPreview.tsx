import { useTranslation } from "mo-sdk";

const MOCK_WAVE = [0, 10, 20, 15, 30, 0, -20, -10, -5, 10, 20, 0];

export function AudioPreview() {
    const { t } = useTranslation("interaction-lab-audio-playback");
    return (
        <div
            style={{
                padding: "16px",
                border: "1px solid #ccc",
                borderRadius: "4px",
                whiteSpace: "pre-wrap",
                background: "#fafafa",
                fontSize: "1.1rem",
                color: "#333",
            }}
        >
            {t("preview_description")}
        </div>
    );
}