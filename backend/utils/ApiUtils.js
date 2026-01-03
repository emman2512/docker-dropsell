const config = require('../config');

const getEndpoint = async (method, paramKeyValue="") => {
    let url = `${config.dropsellAppServer}/api/method/${method}`;
    if (paramKeyValue) {
        url += `?${paramKeyValue}`;
    }
    const apiKey = config.dropsellAppServerApiKey;
    const apiSecret = config.dropsellAppServerApiSecret;

    const response = await fetch(url, {
        method: "GET",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `token ${apiKey}:${apiSecret}`
        }
    });

    if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const data = await response.json();
    return data.message; 
};

const postEndpoint = async (method, body = {}) => {
    const url = `${config.dropsellAppServer}/api/method/${method}`;

    const apiKey = config.dropsellAppServerApiKey;
    const apiSecret = config.dropsellAppServerApiSecret;

    const response = await fetch(url, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `token ${apiKey}:${apiSecret}`
        },
        body: JSON.stringify(body)
    });
    console.log("Response Status:", response.status);

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP error! Status: ${response.status}, Response: ${errorText}`);
    }

    const data = await response.json();
    return data.message; 
};

module.exports = { postEndpoint, getEndpoint };