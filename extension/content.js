console.log("[LeetSync] Content script loaded");

console.log(
    "[LeetSync] Runtime available:",
    Boolean(globalThis.chrome?.runtime?.id)
);

window.addEventListener("message", async event => {

    if (event.source !== window) return;

    if (event.origin !== window.location.origin) return;

    if (event.data?.source !== "LEETSYNC") return;

    const { type, data } = event.data;

    const allowedTypes = [
        "SUBMISSION_CAPTURED",
        "SUBMISSION_ACCEPTED"
    ];

    if (!allowedTypes.includes(type)) return;

    if (!data || !/^\d+$/.test(
        String(data.submission_id)
    )) return;

    console.log("[LeetSync]", type, data);

    if (!globalThis.chrome?.runtime?.id ||
        typeof chrome.runtime.sendMessage !== "function") {

        console.error(
            "[LeetSync] Extension context unavailable. " +
            "Reload the LeetCode page."
        );

        return;
    }

    try {

        const response = await chrome.runtime.sendMessage({
            type: type,
            data: data
        });

        console.log("[LeetSync] Background:", response);

    } catch (error) {

        console.error(
            "[LeetSync] Messaging failed:",
            error.message
        );
    }
});