import { NextResponse } from "next/server";
import { demoFormSchema } from "@/lib/validations";

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const result = demoFormSchema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const { name, email, organization, role, useCase, newsletter } =
      result.data;

    console.log("Demo request received:", {
      name,
      email,
      organization,
      role,
      useCase: useCase.substring(0, 100) + "...",
      newsletter,
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json(
      {
        success: true,
        message: "Demo request received. We'll contact you within 24 hours.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Demo form error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
      },
      { status: 500 }
    );
  }
}
