import type { DataCenter } from "../Authentication/types";
import type { ChannelType } from "./types";

/** Regions in which each channel is available. */
const CHANNEL_DATA_CENTERS: Record<ChannelType, readonly DataCenter[]> = {
    sms: ["IN"],
    whatsapp: ["US", "IN", "EU", "AU", "JP"],
    voice: ["US", "IN", "EU", "AU"]
};

const CHANNEL_DEFAULT_DATA_CENTER: Record<ChannelType, DataCenter> = {
    sms: "IN",
    whatsapp: "US",
    voice: "US"
};

export { CHANNEL_DATA_CENTERS, CHANNEL_DEFAULT_DATA_CENTER };
