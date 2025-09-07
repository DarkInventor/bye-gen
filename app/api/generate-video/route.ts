import { type NextRequest, NextResponse } from "next/server"
import Replicate from "replicate"

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] === VIDEO GENERATION REQUEST STARTED ===")
    const startTime = Date.now()
    
    const replicate = new Replicate({
      auth: process.env.REPLICATE_API_TOKEN,
    })

    const { imageUrl, audioUrl } = await request.json()

    console.log("[v0] Video generation input received:")
    console.log("[v0] - Image URL:", imageUrl)
    console.log("[v0] - Audio URL:", audioUrl)
    console.log("[v0] - Request timestamp:", new Date().toISOString())

    if (!imageUrl || typeof imageUrl !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid image URL provided",
        },
        { status: 400 },
      )
    }

    if (!audioUrl || typeof audioUrl !== "string") {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid audio URL provided",
        },
        { status: 400 },
      )
    }

    console.log("[v0] === STARTING BYTEDANCE/OMNI-HUMAN MODEL EXECUTION ===")
    console.log("[v0] Model: bytedance/omni-human")
    console.log("[v0] Input parameters:")
    console.log("[v0] - image:", imageUrl)
    console.log("[v0] - audio:", audioUrl)

    const output = await replicate.run("bytedance/omni-human", {
      input: {
        image: imageUrl,
        audio: audioUrl,
      },
    })

    const endTime = Date.now()
    const processingTime = (endTime - startTime) / 1000
    
    console.log("[v0] === MODEL EXECUTION COMPLETED ===")
    console.log("[v0] Processing time:", processingTime, "seconds")
    console.log("[v0] Raw output received:")
    console.log("[v0] Full output object:", JSON.stringify(output, null, 2))
    console.log("[v0] Output type:", typeof output)
    
    // Extract the video URL from the output based on Replicate's response structure
    let videoUrl = null
    if (typeof output === 'string') {
      // Direct URL string
      videoUrl = output
      console.log("[v0] Video URL extracted from direct string:", videoUrl)
    } else if (output && typeof output === 'object') {
      // Check if it's a Replicate response object with .output property
      if (output.output && typeof output.output === 'string') {
        videoUrl = output.output
        console.log("[v0] Video URL extracted from output.output:", videoUrl)
      } else if (typeof output.url === 'function') {
        videoUrl = output.url()
        console.log("[v0] Video URL extracted from output.url():", videoUrl)
      } else if (output.urls && output.urls.get) {
        console.log("[v0] Found prediction object with URLs, fetching final result...")
        // This might be a prediction object, we need the actual result
        const predictionResult = await replicate.get(output.urls.get)
        console.log("[v0] Prediction result:", JSON.stringify(predictionResult, null, 2))
        videoUrl = predictionResult.output
      } else {
        console.log("[v0] Unexpected output structure. Available keys:", Object.keys(output))
        // Try to find any URL-like property
        const possibleUrls = Object.entries(output).filter(([key, value]) => 
          typeof value === 'string' && value.includes('replicate.delivery')
        )
        console.log("[v0] Possible URLs found:", possibleUrls)
        if (possibleUrls.length > 0) {
          videoUrl = possibleUrls[0][1]
          console.log("[v0] Using first found URL:", videoUrl)
        }
      }
    }

    console.log("[v0] === FINAL RESULT ===")
    console.log("[v0] Extracted video URL:", videoUrl)
    console.log("[v0] Is valid URL:", videoUrl && typeof videoUrl === 'string' && videoUrl.startsWith('http'))

    const responseData = {
      success: true,
      videoUrl: videoUrl,
      output: output,
      rawOutput: output,
      processingTime: processingTime,
      timestamp: new Date().toISOString()
    }
    
    console.log("[v0] === RESPONSE SENT TO CLIENT ===")
    console.log("[v0] Response data:", JSON.stringify(responseData, null, 2))
    
    return NextResponse.json(responseData)
  } catch (error) {
    const errorTime = Date.now()
    const failedProcessingTime = (errorTime - startTime) / 1000
    
    console.error("[v0] === ERROR OCCURRED ===")
    console.error("[v0] Processing time before error:", failedProcessingTime, "seconds")
    console.error("[v0] Error type:", error.constructor.name)
    console.error("[v0] Error message:", error.message)
    console.error("[v0] Full error object:", error)
    
    if (error.response) {
      console.error("[v0] Error response status:", error.response.status)
      console.error("[v0] Error response data:", error.response.data)
    }
    
    const errorResponse = {
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate video",
      processingTime: failedProcessingTime,
      timestamp: new Date().toISOString()
    }
    
    console.error("[v0] Error response:", JSON.stringify(errorResponse, null, 2))
    
    return NextResponse.json(errorResponse, { status: 500 })
  }
}
