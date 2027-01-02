(() => {
    const originalFetch = window.fetch;

    function emit(type, data) {
        window.postMessage({
            source: "LEETSYNC",
            type: type,
            data: data
        }, window.location.origin);
    }

    window.fetch = async function (...args) {

        const input = args[0];
        const options = args[1] || {};

        const rawUrl = input instanceof Request
            ? input.url
            : String(input);

        const url = new URL(rawUrl, location.href);

        const submitMatch = url.pathname.match(
            /^\/problems\/([^/]+)\/submit\/$/
        );

        const checkMatch = url.pathname.match(
            /^\/submissions\/detail\/(\d+)\/v2\/check\/$/
        );

        let payload = null;

        if (
            url.origin === location.origin &&
            submitMatch
        ) {
            try {
                const body = options.body ??
                    (input instanceof Request
                        ? await input.clone().text()
                        : null);

                if (typeof body === "string") {
                    payload = JSON.parse(body);
                }
            } catch (error) {
                console.warn(
                    "[LeetSync] Payload parsing failed"
                );
            }
        }

        const response = await originalFetch.apply(
            this,
            args
        );

        if (url.origin !== location.origin) {
            return response;
        }

        if (submitMatch && payload && response.ok) {

            response.clone().json().then(result => {

                if (!result.submission_id) return;

                emit("SUBMISSION_CAPTURED", {
                    submission_id: String(
                        result.submission_id
                    ),
                    slug: submitMatch[1],
                    question_id: payload.question_id,
                    language: payload.lang,
                    code: payload.typed_code
                });

            }).catch(console.warn);
        }

        if (checkMatch && response.ok) {

            response.clone().json().then(result => {

                if (
                    result.finished === true &&
                    result.state === "SUCCESS" &&
                    result.status_code === 10 &&
                    result.status_msg === "Accepted"
                ) {
                    emit("SUBMISSION_ACCEPTED", {
                        submission_id: String(
                            result.submission_id ??
                            checkMatch[1]
                        ),
                        question_id: result.question_id,
                        language: result.lang,
                        status: result.status_msg,
                        runtime: result.status_runtime,
                        memory: result.status_memory
                    });
                }

            }).catch(console.warn);
        }

        return response;
    };

    console.log("[LeetSync] Interceptor loaded");

})();