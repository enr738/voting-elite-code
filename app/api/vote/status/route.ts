import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { dataService } from "@/lib/data-service";
import { isValidUuid } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const cookieStore = cookies();
    let voterId = cookieStore.get("voter_id")?.value;
    const votedCookie = cookieStore.get("voted_workshop")?.value;

    // 1. Fast Cache Check: if voted_workshop cookie exists, decode immediately
    if (votedCookie) {
      try {
        const cachedWorkshop = JSON.parse(decodeURIComponent(votedCookie));
        const votingOpen = await dataService.isVotingOpen();

        return NextResponse.json({
          hasVoted: true,
          voterId: voterId || "",
          votingOpen,
          workshop: cachedWorkshop,
          vote: { created_at: cachedWorkshop.timestamp || new Date().toISOString() },
        });
      } catch (e) {
        // Fallback to full verification if parsing failed
      }
    }

    // Check if client provided a redundant copy in header or query if cookie was missing
    if (!voterId) {
      const clientHeaderId = req.headers.get("x-voter-id");
      const queryId = req.nextUrl.searchParams.get("voter_id");
      const fallbackId = clientHeaderId || queryId;

      if (fallbackId && isValidUuid(fallbackId)) {
        voterId = fallbackId;
      }
    }

    // Check if voting is open
    const votingOpen = await dataService.isVotingOpen();

    // If voterId is present and valid, check if they already voted in the sheet
    let existingVoteInfo = null;
    if (voterId && isValidUuid(voterId)) {
      existingVoteInfo = await dataService.getVoteByVoterId(voterId);
    } else {
      // Generate a new random voter UUID v4
      voterId = crypto.randomUUID();
    }

    const response = NextResponse.json({
      hasVoted: Boolean(existingVoteInfo),
      voterId,
      votingOpen,
      workshop: existingVoteInfo?.workshop || null,
      vote: existingVoteInfo?.vote || null,
    });

    // Ensure long-lived 1-year httpOnly cookie is set/refreshed
    response.cookies.set({
      name: "voter_id",
      value: voterId,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 365 * 24 * 60 * 60, // 1 year
      path: "/",
    });

    // If verified that they already voted, set the fast cookie
    if (existingVoteInfo && existingVoteInfo.workshop) {
      const votedPayload = JSON.stringify({
        id: existingVoteInfo.workshop.id,
        title: existingVoteInfo.workshop.title,
        title_en: existingVoteInfo.workshop.title_en,
        color: existingVoteInfo.workshop.color,
        position: existingVoteInfo.workshop.position,
        timestamp: existingVoteInfo.vote?.created_at || new Date().toISOString(),
      });
      response.cookies.set({
        name: "voted_workshop",
        value: encodeURIComponent(votedPayload),
        httpOnly: false,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 365 * 24 * 60 * 60,
        path: "/",
      });
    }

    return response;
  } catch (error: any) {
    console.error("[API vote/status] Error:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
