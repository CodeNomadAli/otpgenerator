// /app/api/verify-otp/route.ts
import { NextRequest, NextResponse } from "next/server";
import twilio from "twilio";

const accountSid = process.env.TWILIO_ACCOUNT_SID!;
const authToken = process.env.TWILIO_AUTH_TOKEN!;
const verifyServiceSid = process.env.TWILIO_VERIFY_SERVICE_SID!;

const client = twilio(accountSid, authToken);


export async function POST(req: NextRequest) {
  try {
    const { phone, code } = await req.json();

    // Make sure phone is in E.164 format
    let formattedPhone = phone;
    if (!phone.startsWith("+")) {
      formattedPhone = "+92" + phone.replace(/^0/, ""); // Example for Pakistan
    }

    const verificationCheck = await client.verify.v2
      .services(verifyServiceSid)
      .verificationChecks.create({
        to: formattedPhone,
        code: code,
      });

    // Twilio returns status: "approved" if OTP is correct
    return NextResponse.json({
      success: true,
      status: verificationCheck.status,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}