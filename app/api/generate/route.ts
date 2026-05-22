import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic();

const PROMPTS: Record<string, (ctx: Record<string, string>) => string> = {
  "google-description": (ctx) =>
    `Write a compelling Google Business Profile description for a ${ctx.trade} business called "${ctx.name}" in ${ctx.city}.
    Keep it under 750 characters. Focus on trust, experience, and local service.
    Write in first person as the business owner. No quotes around the output.`,

  "review-request": (ctx) =>
    `Write a short, friendly text message a ${ctx.trade} contractor named "${ctx.name}" in ${ctx.city} can send to a past customer asking for a Google review.
    Keep it under 160 characters (one SMS). Natural and personal, not salesy. No quotes around the output.`,

  "about-us": (ctx) =>
    `Write a short "About Us" paragraph for a ${ctx.trade} business called "${ctx.name}" in ${ctx.city}.
    3-4 sentences. Emphasize local roots, reliability, and quality work.
    Write in first person. No quotes around the output.`,

  "services-list": (ctx) =>
    `List 8-10 specific services that a typical ${ctx.trade} contractor in ${ctx.city} would offer.
    Format as a simple bullet list. Be specific and practical — things real customers would search for. No intro sentence.`,
};

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { type, name, city, trade } = body;

  if (!type || !name || !city || !trade) {
    return NextResponse.json({ error: "Missing parameters" }, { status: 400 });
  }

  const promptFn = PROMPTS[type];
  if (!promptFn) {
    return NextResponse.json({ error: "Unknown generation type" }, { status: 400 });
  }

  const message = await client.messages.create({
    model: "claude-haiku-4-5-20251001",
    max_tokens: 512,
    messages: [
      {
        role: "user",
        content: promptFn({ name, city, trade }),
      },
    ],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";

  return NextResponse.json({ result: text });
}
