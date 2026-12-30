import { cookies } from "next/headers";
import { FAILURE_MESSAGES } from "@/services/ams/failures";
import { callAms, failureOf, logFailure, PAGE_TIME_LIMIT } from "@/services/ams/server";
import { WriteBlockedError } from "@/services/ams/writeProtection";
import { SESSION_COOKIE, sessionCookieOptions, USER_COOKIE } from "@/lib/session";
import { ORIGINAL_HOME_PAGE, toAppRoute } from "@/lib/routes";
import type { AmsResult, SessionUser } from "@/types/ams";

interface ProfileBundle {
  userDic: {
    USERNAME: string;
    CALLING_NAME: string;
    LOCATION_ID: string;
    LOCATION: string;
    DESIGNATION_ID: string;
    DESIGNATION: string;
  };
}

/** "/AMSCEB/Main/categoryselect" (or a full URL) -> "Main/categoryselect". */
const amsPath = (url: string) => new URL(url, "http://ams.local").pathname.replace(/^\/amsceb\/?/i, "");

const failure = (errorMessage: string, errorShow = "", status = 200) =>
  Response.json(
    { isSuccess: false, errorShow, errorMessage, exceptionDetail: null, dataBundle: null } satisfies AmsResult<null>,
    { status },
  );

// Signs in the way the original login page does, and keeps the AMS session on our server.
export async function POST(request: Request) {
  let credentials: { serviceNumber?: unknown; password?: unknown };
  try {
    credentials = await request.json();
  } catch {
    return failure("Invalid request", "", 400);
  }

  try {
    // 1. Main/LogInPressed, sent from the login page with the original payload.
    const login = await callAms({
      method: "POST",
      path: "Main/LogInPressed",
      page: "",
      body: JSON.stringify({ serviceNumber: credentials.serviceNumber, password: credentials.password }),
      contentType: "application/json; charset=utf-8",
      expectJson: true,
      timeLimit: PAGE_TIME_LIMIT,
    });
    if (login.kind !== "ok") return failure("Login failed");
    if (!login.response.ok) return failure(FAILURE_MESSAGES.error.text, "", 502);

    const result = (await login.response.json()) as AmsResult<string>;
    if (!result.isSuccess) {
      // Pass the original messages through; the login page shows them as the original does.
      return Response.json(result);
    }

    // 2. The original browser then opens the page AMS names (dataBundle). Open it the same way.
    const nextPagePath = amsPath(result.dataBundle) || ORIGINAL_HOME_PAGE;
    const nextPage = await callAms({
      method: "GET",
      path: nextPagePath,
      page: "",
      cookieJar: login.cookieJar,
      expectJson: false,
      timeLimit: PAGE_TIME_LIMIT,
    });
    if (nextPage.kind !== "ok") return failure("Login failed");
    if (!nextPage.response.ok) return failure(FAILURE_MESSAGES.error.text, "", 502);
    await nextPage.response.arrayBuffer();

    // 3. The original prints the user's name and work location into each page on the server.
    //    This action returns the same details for the signed-in user.
    const profile = await callAms({
      method: "POST",
      path: "Configuration/EditUserInitialDataRequested",
      page: nextPagePath,
      body: "{}",
      contentType: "application/json; charset=utf-8",
      cookieJar: nextPage.cookieJar,
      expectJson: true,
      timeLimit: PAGE_TIME_LIMIT,
    });
    if (profile.kind !== "ok") return failure("Login failed");
    if (!profile.response.ok) return failure(FAILURE_MESSAGES.error.text, "", 502);

    const profileResult = (await profile.response.json()) as AmsResult<ProfileBundle>;
    if (!profileResult.isSuccess || !profileResult.dataBundle?.userDic) {
      // Without the profile we can't show the header or apply location rules, so don't leave a
      // half-signed-in session behind.
      return Response.json({ ...profileResult, dataBundle: null });
    }

    const u = profileResult.dataBundle.userDic;
    const user: SessionUser = {
      username: u.USERNAME,
      callingName: u.CALLING_NAME,
      locationId: u.LOCATION_ID,
      location: u.LOCATION,
      designationId: u.DESIGNATION_ID,
      designation: u.DESIGNATION,
    };
    const store = await cookies();
    store.set(SESSION_COOKIE, encodeURIComponent(profile.cookieJar), sessionCookieOptions);
    store.set(USER_COOKIE, encodeURIComponent(JSON.stringify(user)), sessionCookieOptions);

    return Response.json({ ...result, dataBundle: toAppRoute(result.dataBundle) });
  } catch (error) {
    if (error instanceof WriteBlockedError) {
      return failure("AMS opened a page that the production write protection does not recognise", "", 403);
    }
    logFailure("sign-in", error);
    return failure(FAILURE_MESSAGES[failureOf(error)].text, "", 502);
  }
}
