import { NextResponse, type NextRequest } from "next/server";
import { search } from "@/lib/search";

// Suggestions de la barre de recherche (Navbar).
// GET /api/search?q=mobile%20money&limit=8
export function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const limit = Math.min(Number(request.nextUrl.searchParams.get("limit")) || 8, 20);
  const results = search(q.slice(0, 100), limit);
  return NextResponse.json(
    { query: q, results },
    // Contenus statiques : réponse réutilisable par le navigateur et le CDN.
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=3600" } },
  );
}
