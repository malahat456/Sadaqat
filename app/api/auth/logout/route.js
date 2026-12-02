import { NextResponse } from "next/server";
import { deleteSessionCookie } from "@/app/lib/session";

export async function POST(request) {
  try {
    const response = NextResponse.json({ message: "Logout successful" });
    const deleteCookie = deleteSessionCookie();
    response.cookies.set(deleteCookie.name, deleteCookie.value, {
      httpOnly: deleteCookie.httpOnly,
      secure: deleteCookie.secure,
      sameSite: deleteCookie.sameSite,
      maxAge: deleteCookie.maxAge,
      path: deleteCookie.path,
    });
    return response;
  } catch (error) {
    console.error("Logout error:", error);
    return NextResponse.json({ error: "An error occurred during logout" }, { status: 500 });
  }
}
