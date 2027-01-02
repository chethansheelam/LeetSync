chrome.storage.local.setAccessLevel({
    accessLevel: "TRUSTED_CONTEXTS"
}).catch(console.error);

console.log("[LeetSync] Background worker started");

let queue = Promise.resolve();

async function getDailyChallenge() {

    const response = await fetch(
        "https://leetcode.com/graphql/",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            credentials: "omit",
            body: JSON.stringify({
                operationName: "questionOfToday",
                query: `
                    query questionOfToday {
                        activeDailyCodingChallengeQuestion {
                            date
                            link
                            question {
                                questionFrontendId
                                title
                                titleSlug
                                difficulty
                            }
                        }
                    }
                `,
                variables: {}
            })
        }
    );

    if (!response.ok) {
        throw new Error(
            `GraphQL HTTP error: ${response.status}`
        );
    }

    const result = await response.json();

    const daily =
        result.data?.activeDailyCodingChallengeQuestion;

    if (!daily?.question || result.errors?.length) {
        throw new Error("Daily challenge unavailable");
    }

    return daily;
}
async function syncToBackend(syncData) {

    const settings = await chrome.storage.local.get(
        "apiKey"
    );

    if (!settings.apiKey) {
        throw new Error("Backend API key not configured");
    }

    const response = await fetch(
        "http://127.0.0.1:8000/sync",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-API-Key": settings.apiKey
            },
            body: JSON.stringify(syncData),
            signal: AbortSignal.timeout(20000)
        }
    );

    if (!response.ok) {

        throw new Error(
            `Backend sync failed: HTTP ${response.status}`
        );
    }

    const result = await response.json();

    if (!["created", "updated", "skipped"].includes(
        result.status
    )) {
        throw new Error("Unexpected sync response");
    }

    return result;
}

async function processSubmission(message) {

    const { type, data } = message;

    const id = String(data.submission_id);

    const key = `submission_${id}`;

    const stored = await chrome.storage.local.get(key);

    const record = stored[key] || {};

    if (record.processed) {
        return { status: "already_processed" };
    }

    if (type === "SUBMISSION_CAPTURED") {
        record.submission = data;
    }

    if (type === "SUBMISSION_ACCEPTED") {
        record.verdict = data;
    }

    await chrome.storage.local.set({
        [key]: record
    });

    // Wait until both events have arrived
    if (!record.submission || !record.verdict) {
        return {
            status: "waiting",
            submission_id: id
        };
    }

    const submission = record.submission;
    const verdict = record.verdict;

    if (
        verdict.status !== "Accepted" ||
        String(submission.question_id) !==
            String(verdict.question_id) ||
        submission.language !== verdict.language ||
        typeof submission.code !== "string" ||
        !submission.code.trim()
    ) {
        throw new Error("Invalid submission data");
    }

    const daily = await getDailyChallenge();

    if (submission.slug !== daily.question.titleSlug) {

        await chrome.storage.local.remove(key);

        return {
            status: "ignored",
            reason: "Not today's daily challenge"
        };
    }

    const syncData = {
        submission_id: id,
        problem_id: daily.question.questionFrontendId,
        title: daily.question.title,
        slug: daily.question.titleSlug,
        difficulty: daily.question.difficulty,
        challenge_date: daily.date,
        language: submission.language,
        code: submission.code,
        status: verdict.status,
        runtime: verdict.runtime,
        memory: verdict.memory
    };

    console.log(
        "[LeetSync] READY FOR SYNC:",
        syncData
    );

    // Preserve data before attempting upload
    await chrome.storage.local.set({
        [key]: {
            ...record,
            syncData: syncData,
            processed: false
        }
    });

    try {

        const result = await syncToBackend(syncData);

        await chrome.storage.local.set({
            latestSubmission: syncData,

            latestSync: {
                ...result,
                synced_at: new Date().toISOString()
            },

            [key]: {
                processed: true,
                result: result
            }
        });

        console.log(
            "[LeetSync] GITHUB SYNC SUCCESS:",
            result
        );

        return {
            status: "synced",
            result: result
        };

    } catch (error) {

        console.error(
            "[LeetSync] GITHUB SYNC FAILED:",
            error.message
        );

        await chrome.storage.local.set({
            [key]: {
                ...record,
                syncData: syncData,
                processed: false,
                error: error.message
            }
        });

        return {
            status: "sync_failed",
            message: error.message
        };
    }
}


chrome.runtime.onMessage.addListener(
    (message, sender, sendResponse) => {

        if (
            sender.id !== chrome.runtime.id ||
            !sender.url?.startsWith(
                "https://leetcode.com/"
            )
        ) {
            return false;
        }

        if (![
            "SUBMISSION_CAPTURED",
            "SUBMISSION_ACCEPTED"
        ].includes(message.type)) {
            return false;
        }

        queue = queue.then(async () => {

            try {
                const result =
                    await processSubmission(message);

                sendResponse(result);

            } catch (error) {

                console.error("[LeetSync]", error);

                sendResponse({
                    status: "error",
                    message: error.message
                });
            }

        });

        return true;
    }
);