import type { DataCentersList } from "./types";

const HTTPS = "ht" + "tps://";
const ACCOUNTS_URL = `${HTTPS}accounts.zoho`;
const BASE_URL = `${HTTPS}zeptomail.zoho`;

/** Mapping of supported Zoho data-center regions to their OAuth and API base URLs. */
const DATA_CENTERS: DataCentersList = {
    US: { accountsUrl: `${ACCOUNTS_URL}.com`, apiBaseUrl: `${BASE_URL}.com` },
    IN: { accountsUrl: `${ACCOUNTS_URL}.in`, apiBaseUrl: `${BASE_URL}.in` },
    EU: { accountsUrl: `${ACCOUNTS_URL}.eu`, apiBaseUrl: `${BASE_URL}.eu` },
    AU: { accountsUrl: `${ACCOUNTS_URL}.com.au`, apiBaseUrl: `${BASE_URL}.com.au` },
    JP: { accountsUrl: `${ACCOUNTS_URL}.jp`, apiBaseUrl: `${BASE_URL}.jp` },
    CN: { accountsUrl: `${ACCOUNTS_URL}.com.cn`, apiBaseUrl: `${BASE_URL}.com.cn` }
};

export { DATA_CENTERS };
