import { NextResponse, type NextRequest } from "next/server"

function goHome(request: NextRequest) {
  return NextResponse.redirect(new URL("/", request.url), 303)
}

export { goHome as GET, goHome as POST }
