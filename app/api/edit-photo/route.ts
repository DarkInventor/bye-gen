import { type NextRequest, NextResponse } from "next/server"
import Replicate from "replicate"

export async function POST(request: NextRequest) {
  try {
    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    })

    const { imageUrl, prompt } = await request.json()

    console.log("[v0] === PHOTO EDITING REQUEST STARTED ===")
    console.log("[v0] Running SeedEdit model with image:", imageUrl?.substring(0, 100) + "...", "and prompt:", prompt)

    const prediction = await replicate.predictions.create({
      model: "bytedance/seededit-3.0",
      input: {
        image: imageUrl,
        prompt: prompt,
        guidance_scale: 5.5,
        seed: Math.floor(Math.random() * 1000000),
      },
    })

    console.log("[v0] Prediction created with ID:", prediction.id)
    console.log("[v0] Initial prediction status:", prediction.status)

    // Wait for the prediction to complete
    let finalPrediction = prediction
    while (finalPrediction.status === "starting" || finalPrediction.status === "processing") {
      console.log("[v0] Waiting for prediction to complete... Status:", finalPrediction.status)
      await new Promise((resolve) => setTimeout(resolve, 1000)) // Wait 1 second
      finalPrediction = await replicate.predictions.get(prediction.id)
    }

    console.log("[v0] === PREDICTION COMPLETED ===")
    console.log("[v0] Final status:", finalPrediction.status)
    console.log("[v0] Full prediction object:", JSON.stringify(finalPrediction, null, 2))

    if (finalPrediction.status === "failed") {
      console.error("[v0] Prediction failed with error:", finalPrediction.error)
      throw new Error(`SeedEdit model failed: ${finalPrediction.error}`)
    }

    if (finalPrediction.status === "canceled") {
      console.error("[v0] Prediction was canceled")
      throw new Error("SeedEdit model prediction was canceled")
    }

    if (finalPrediction.status !== "succeeded") {
      console.error("[v0] Unexpected prediction status:", finalPrediction.status)
      throw new Error(`Unexpected prediction status: ${finalPrediction.status}`)
    }

    const output = finalPrediction.output
    console.log("[v0] SeedEdit output type:", typeof output)
    console.log("[v0] SeedEdit output:", output)

    let editedImageUrl = ""

    if (typeof output === "string" && output.startsWith("http")) {
      // Direct string URL
      editedImageUrl = output
      console.log("[v0] Extracted URL from direct string:", editedImageUrl)
    } else if (typeof output === "object" && output !== null) {
      // Check for various possible response formats
      if ("output" in output && typeof output.output === "string" && output.output.startsWith("http")) {
        editedImageUrl = output.output
        console.log("[v0] Extracted URL from output.output:", editedImageUrl)
      } else if (Array.isArray(output) && output.length > 0 && typeof output[0] === "string") {
        editedImageUrl = output[0]
        console.log("[v0] Extracted URL from array[0]:", editedImageUrl)
      } else {
        console.error("[v0] Could not find valid URL in output object:", output)
        throw new Error("No valid image URL found in model output")
      }
    } else {
      console.error("[v0] Invalid output format. Type:", typeof output, "Value:", output)
      throw new Error("Invalid output format from SeedEdit model")
    }

    console.log("[v0] === SUCCESS ===")
    console.log("[v0] Final extracted image URL:", editedImageUrl)

    return NextResponse.json({
      success: true,
      editedImageUrl: editedImageUrl,
      output: editedImageUrl,
    })
  } catch (error) {
    console.error("[v0] === ERROR OCCURRED ===")
    console.error("[v0] Error editing photo:", error)
    console.error("[v0] Error type:", error?.constructor?.name)
    console.error("[v0] Error message:", error?.message)

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to edit photo",
      },
      { status: 500 },
    )
  }
}
