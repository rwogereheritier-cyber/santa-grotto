import { fail } from "@/lib/api";

export const dynamic = "force-dynamic";

// Unknown API paths still answer in JSON, never with an HTML 404 page.
const notFound = async () => fail("Unknown API route.", 404);
export { notFound as GET, notFound as POST, notFound as PUT, notFound as PATCH, notFound as DELETE };
