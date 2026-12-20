import { NextResponse } from "next/server";
import { verify } from "otplib";
import {
  createSession,
  SESSION_COOKIE,
  SESSION_SECRET_ENV,
} from "@/lib/auth";

function configurationError(missing: string[]) {
  return NextResponse.json(
    {
      success: false,
      error: `Missing required environment variables: ${missing.join(", ")}.`,
      message: `Admin login is not configured. Set ${missing.join(" and ")} in the deployment environment.`,
      missingEnvironmentVariables: missing,
    },
    { status: 500 },
  );
}

export async function POST(request: Request) {
  const totpSecret = process.env.PORTFOLIO_TOTP_SECRET;
  const sessionSecret = process.env[SESSION_SECRET_ENV];
  const missing = [
    !totpSecret && "PORTFOLIO_TOTP_SECRET",
    !sessionSecret && SESSION_SECRET_ENV,
  ].filter((name): name is string => Boolean(name));

  if (!totpSecret || !sessionSecret) {
    return configurationError(missing);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        success: false,
        error: "Request body must be valid JSON.",
        message: "Invalid request.",
      },
      { status: 400 },
    );
  }

  const code =
    body && typeof body === "object" && "code" in body
      ? body.code
      : undefined;

  if (typeof code !== "string" || !/^\d{6}$/.test(code)) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid code format.",
        message: "Enter the 6-digit authenticator code.",
      },
      { status: 400 },
    );
  }

  let result: Awaited<ReturnType<typeof verify>>;
  try {
    result = await verify({
      secret: totpSecret,
      token: code,
    });
  } catch (error) {
    console.error("TOTP verification failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: "TOTP verification failed. Check PORTFOLIO_TOTP_SECRET.",
        message: "Could not verify the authenticator code.",
      },
      { status: 500 },
    );
  }

  if (!result.valid) {
    return NextResponse.json(
      {
        success: false,
        error: "Invalid or expired code.",
        message: "Invalid or expired code.",
      },
      { status: 401 },
    );
  }

  let session: string;
  try {
    session = await createSession();
  } catch (error) {
    console.error("Admin session signing failed:", error);
    return NextResponse.json(
      {
        success: false,
        error: `Could not sign the session. Check ${SESSION_SECRET_ENV}.`,
        message: "Could not create an admin session.",
      },
      { status: 500 },
    );
  }

  const response = NextResponse.json({
    success: true,
    message: "Authentication successful.",
  });

  response.cookies.set({
    name: SESSION_COOKIE,
    value: session,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24,
  });

  return response;
}
