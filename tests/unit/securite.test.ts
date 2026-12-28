import { describe, expect, it } from "vitest";
import { isOpenAuthRoute } from "@/lib/auth-routes";
import { isPushEndpoint } from "@/lib/push-endpoint";

describe("routes d'authentification ouvertes", () => {
  it.each([
    ["GET", "/get-session"],
    ["POST", "/sign-up/email"],
    ["POST", "/sign-in/email"],
    ["POST", "/email-otp/verify-email"],
    ["POST", "/reset-password"],
    ["GET", "/reset-password/AbC123_-x"],
    ["GET", "/callback/google"],
  ])("%s %s répond", (method, path) => expect(isOpenAuthRoute(method, `/api/auth${path}`)).toBe(true));

  it.each([
    ["POST", "/sign-in/email-otp"],
    ["POST", "/email-otp/reset-password"],
    ["POST", "/update-user"],
    ["POST", "/change-email"],
    ["GET", "/admin/list-users"],
    ["POST", "/admin/set-role"],
    ["GET", "/sign-in/email"],
    ["POST", "//sign-in/email-otp"],
    ["POST", "/sign-in/email/../email-otp"],
  ])("%s %s est fermée", (method, path) => expect(isOpenAuthRoute(method, `/api/auth${path}`)).toBe(false));
});

describe("adresses de notification", () => {
  it.each([
    "https://fcm.googleapis.com/fcm/send/abc",
    "https://web.push.apple.com/QABC",
    "https://updates.push.services.mozilla.com/wpush/v2/abc",
    "https://wns2-par02p.notify.windows.com/w/?token=abc",
  ])("accepte %s", (url) => expect(isPushEndpoint(url)).toBe(true));

  it.each([
    "https://db:5432/",
    "https://127.0.0.1/",
    "http://fcm.googleapis.com/x",
    "https://fcm.googleapis.com:8443/x",
    "https://fcm.googleapis.com@exemple.test/x",
    "https://fcm.googleapis.com.exemple.test/x",
    "https://evilpush.apple.com/x",
    "pas une adresse",
  ])("refuse %s", (url) => expect(isPushEndpoint(url)).toBe(false));
});
