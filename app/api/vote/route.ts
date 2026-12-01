import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import crypto from "crypto";
import { dataService } from "@/lib/data-service";
import {
  computeDeviceHash,
  extractClientIp,
  checkRateLimit,
  isValidUuid,
} from "@/lib/security";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const ip = extractClientIp(req.headers);
    const userAgent = req.headers.get("user-agent") || "unknown";

    // 1. IP Rate Limiting (Generous 30 votes/minute per IP for shared venue Wi-Fi)
    const rateCheck = checkRateLimit(ip, 30, 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message: "Too many voting requests from this network. Please wait a moment.",
          retryAfter: rateCheck.retryAfter,
        },
        { status: 429 }
      );
    }

    // 2. Parse request body
    const body = await req.json().catch(() => null);
    if (!body || !body.workshop_id) {
      return NextResponse.json(
        { error: "BAD_REQUEST", message: "Workshop ID is required." },
        { status: 400 }
      );
    }

    const { workshop_id, client_voter_id } = body;

    // 3. Check if voting is open
    const isVotingOpen = await dataService.isVotingOpen();
    if (!isVotingOpen) {
      return NextResponse.json(
        { error: "VOTING_CLOSED", message: "Voting has been closed by the organizers." },
        { status: 400 }
      );
    }

    // 4. Resolve voter_id: check httpOnly cookie first, then client redundant copy if valid UUID
    const cookieStore = cookies();
    let voterId = cookieStore.get("voter_id")?.value;

    if (!voterId && client_voter_id && isValidUuid(client_voter_id)) {
      voterId = client_voter_id;
    }

    if (!voterId || !isValidUuid(voterId)) {
      voterId = crypto.randomUUID();
    }

    // 5. Compute technical device fingerprint for audit purposes
    const deviceHash = computeDeviceHash(ip, userAgent);

    // 6. Submit vote to database (enforced by UNIQUE constraint in DB)
    try {
      const result = await dataService.submitVote(workshop_id, voterId, deviceHash);

      const response = NextResponse.json({
        success: true,
        voterId,
        workshop: result.workshop,
        vote: result.vote,
      });

      // Set/refresh 1-year httpOnly voter_id cookie
      response.cookies.set({
        name: "voter_id",
        value: voterId,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 365 * 24 * 60 * 60, // 1 year
        path: "/",
      });

      const votedTimestamp =
        (result.vote as any)?.timestamp ||
        (result.vote as any)?.created_at ||
        new Date().toISOString();

      // Set voted_workshop cookie for instant zero-latency loading on repeat visits
      const votedPayload = JSON.stringify({
        id: result.workshop.id,
        title: result.workshop.title,
        title_en: result.workshop.title_en,
        color: result.workshop.color,
        position: result.workshop.position,
        timestamp: votedTimestamp,
      });
      response.cookies.set({
        name: "voted_workshop",
        value: encodeURIComponent(votedPayload),
        httpOnly: false, // accessible to client for fast initial render
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 365 * 24 * 60 * 60, // 1 year
        path: "/",
      });

      return response;
    } catch (err: any) {
      if (err.message === "ALREADY_VOTED") {
        return NextResponse.json(
          {
            error: "ALREADY_VOTED",
            message: "You have already voted from this browser.",
          },
          { status: 409 }
        );
      }

      if (err.message === "VOTING_CLOSED") {
        return NextResponse.json(
          { error: "VOTING_CLOSED", message: "Voting has closed." },
          { status: 400 }
        );
      }

      if (err.message === "WORKSHOP_NOT_FOUND") {
        return NextResponse.json(
          { error: "WORKSHOP_NOT_FOUND", message: "Selected workshop not found." },
          { status: 404 }
        );
      }

      throw err;
    }
  } catch (error: any) {
    console.error("[API vote] Error submitting vote:", error);
    return NextResponse.json(
      { error: "SERVER_ERROR", message: "Failed to record vote. Please try again." },
      { status: 500 }
    );
  }
}
