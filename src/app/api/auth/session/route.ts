import { getSessionUser } from "@/lib/session";

// Lets client components read the signed-in user's name and work location.
export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json(null, { status: 401 });
  return Response.json(user);
}
