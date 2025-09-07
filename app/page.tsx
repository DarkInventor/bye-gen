"use client"

import type React from "react"
import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Upload, ImageIcon, Music, Wand2, Download, Sparkles, Play, ArrowRight } from "lucide-react"

export default function PhotoToVideoApp() {
  const [photo, setPhoto] = useState<File | null>(null)
  const [audio, setAudio] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [editPrompt, setEditPrompt] = useState("")
  const [showEditInput, setShowEditInput] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [editedPhotoUrl, setEditedPhotoUrl] = useState<string | null>(null)
  const [videoResult, setVideoResult] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState("")

  const photoInputRef = useRef<HTMLInputElement>(null)
  const audioInputRef = useRef<HTMLInputElement>(null)

  const uploadFile = async (file: File): Promise<string> => {
    const formData = new FormData()
    formData.append("file", file)

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    })

    const result = await response.json()
    if (!result.success) {
      throw new Error(result.error)
    }

    return result.url
  }

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setPhoto(file)
      const reader = new FileReader()
      reader.onload = (e) => {
        setPhotoPreview(e.target?.result as string)
        setShowEditInput(true)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setAudio(file)
    }
  }

  const handleEditPhoto = async () => {
    if (!photo || !editPrompt.trim()) return

    setIsEditing(true)
    setCurrentStep("Uploading photo...")
    setProgress(10)

    try {
      // Upload photo
      const imageUrl = await uploadFile(photo)
      setProgress(25)
      setCurrentStep("Editing your photo...")

      // Call edit API
      const response = await fetch("/api/edit-photo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageUrl,
          prompt: editPrompt,
        }),
      })

      const result = await response.json()
      if (!result.success) {
        throw new Error(result.error)
      }

      console.log("[v0] Edit photo result:", result)
      const editedUrl = result.editedImageUrl || result.output
      console.log("[v0] Setting edited photo URL:", editedUrl)
      setEditedPhotoUrl(editedUrl)
      setProgress(100)
      setCurrentStep("Photo editing complete!")
    } catch (error) {
      console.error("Error editing photo:", error)
      setCurrentStep(`Error editing photo. Please try again.: ${error}`)
    } finally {
      setIsEditing(false)
    }
  }

  const handleGenerateVideo = async () => {
    if (!photo || !audio) return

    setIsGenerating(true)
    setCurrentStep("Uploading files...")
    setProgress(60)

    try {
      let imageUrl: string
      if (editedPhotoUrl) {
        imageUrl = typeof editedPhotoUrl === "string" ? editedPhotoUrl : editedPhotoUrl.toString()
        console.log("[v0] Using edited photo URL:", imageUrl)
      } else {
        imageUrl = await uploadFile(photo)
        console.log("[v0] Using original photo URL:", imageUrl)
      }

      setProgress(70)
      setCurrentStep("Uploading audio...")

      const audioUrl = await uploadFile(audio)
      setProgress(75)
      setCurrentStep("Generating your video...")

      if (!imageUrl || typeof imageUrl !== "string") {
        throw new Error("Invalid image URL")
      }

      console.log("[v0] Sending to video API:", { imageUrl, audioUrl })

      // Call video generation API
      const response = await fetch("/api/generate-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          imageUrl,
          audioUrl,
        }),
      })

      const result = await response.json()
      console.log("[v0] Video generation result:", result)

      if (!result.success) {
        throw new Error(result.error)
      }

      const outputUrl = result.videoUrl || result.output
      setVideoResult(outputUrl)
      setProgress(100)
      setCurrentStep("Video generation complete!")
    } catch (error) {
      console.error("Error generating video:", error)
      setCurrentStep(`Error generating video: ${error}`)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleDownload = () => {
    if (videoResult) {
      const link = document.createElement("a")
      link.href = videoResult
      link.download = "generated-video.mp4"
      link.click()
    }
  }

  const handleDownloadImage = () => {
    if (editedPhotoUrl) {
      const link = document.createElement("a")
      link.href = editedPhotoUrl
      link.download = "enhanced-photo.jpg"
      link.click()
    }
  }

  const resetApp = () => {
    setPhoto(null)
    setAudio(null)
    setPhotoPreview(null)
    setEditPrompt("")
    setShowEditInput(false)
    setEditedPhotoUrl(null)
    setVideoResult(null)
    setProgress(0)
    setCurrentStep("")
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-white/80 backdrop-blur-md sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center">
                <Sparkles className="h-4 w-4 text-white" />
              </div>
              <h1 className="text-xl font-semibold text-foreground">AI Avatar Studio</h1>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant="secondary" className="text-xs">
                Beta
              </Badge>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-6xl">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-3 py-1 rounded-full text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            AI-Powered Video Generation
          </div>
          <h2 className="text-5xl font-bold text-foreground mb-6 text-balance leading-tight">
            Transform Photos into
            <span className="text-primary block">Talking Avatars</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-8 text-pretty max-w-2xl mx-auto leading-relaxed">
            Upload your photo and audio to create professional AI-generated videos. Optionally edit your image with AI
            before generating your avatar.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 mb-12">
          {/* Photo Upload */}
          <Card className="group border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg bg-white">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <ImageIcon className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle className="text-lg">Upload Photo</CardTitle>
                  <CardDescription className="text-sm">JPG, PNG up to 10MB</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div
                className="relative flex flex-col items-center justify-center p-8 cursor-pointer rounded-xl bg-muted/30 hover:bg-muted/50 transition-all duration-300 border-2 border-dashed border-border/50 group-hover:border-primary/30 min-h-[200px]"
                onClick={() => photoInputRef.current?.click()}
              >
                {photoPreview ? (
                  <div className="text-center w-full">
                    <div className="relative inline-block">
                      <img
                        src={photoPreview || "/placeholder.svg"}
                        alt="Preview"
                        className="max-w-full max-h-32 rounded-lg object-cover shadow-sm"
                      />
                      <div className="absolute -top-2 -right-2">
                        <Badge className="bg-green-500 text-white text-xs">✓</Badge>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-foreground mt-3">Photo uploaded</p>
                    <p className="text-xs text-muted-foreground">Click to change</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4 mx-auto">
                      <Upload className="h-6 w-6 text-primary" />
                    </div>
                    <p className="text-sm font-medium text-foreground mb-1">Click to upload photo</p>
                    <p className="text-xs text-muted-foreground">or drag and drop</p>
                  </div>
                )}
              </div>
              <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </CardContent>
          </Card>

          {/* Audio Upload */}
          <Card className="group border border-border/50 hover:border-primary/30 transition-all duration-300 hover:shadow-lg bg-white">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Music className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <CardTitle className="text-lg">Upload Audio</CardTitle>
                  <CardDescription className="text-sm">MP3, WAV up to 25MB</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div
                className="relative flex flex-col items-center justify-center p-8 cursor-pointer rounded-xl bg-muted/30 hover:bg-muted/50 transition-all duration-300 border-2 border-dashed border-border/50 group-hover:border-primary/30 min-h-[200px]"
                onClick={() => audioInputRef.current?.click()}
              >
                {audio ? (
                  <div className="text-center w-full">
                    <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mb-4 mx-auto relative">
                      <Music className="h-8 w-8 text-accent" />
                      <div className="absolute -top-2 -right-2">
                        <Badge className="bg-green-500 text-white text-xs">✓</Badge>
                      </div>
                    </div>
                    <p className="text-sm font-medium text-foreground mb-1 truncate max-w-full">{audio.name}</p>
                    <p className="text-xs text-muted-foreground">Click to change</p>
                  </div>
                ) : (
                  <div className="text-center">
                    <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center mb-4 mx-auto">
                      <Upload className="h-6 w-6 text-accent" />
                    </div>
                    <p className="text-sm font-medium text-foreground mb-1">Click to upload audio</p>
                    <p className="text-xs text-muted-foreground">or drag and drop</p>
                  </div>
                )}
              </div>
              <input ref={audioInputRef} type="file" accept="audio/*" onChange={handleAudioUpload} className="hidden" />
            </CardContent>
          </Card>
        </div>

        {showEditInput && (
          <Card className="mb-12 border border-accent/20 bg-gradient-to-br from-accent/5 to-primary/5 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Wand2 className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <CardTitle className="text-lg">Enhance Your Photo</CardTitle>
                  <CardDescription>Optional: Describe how you'd like to improve your photo with AI</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-white rounded-xl p-4 border border-border/50">
                <Label htmlFor="edit-prompt" className="text-sm font-medium text-foreground mb-2 block">
                  What would you like to change?
                </Label>
                <Textarea
                  id="edit-prompt"
                  placeholder="Try: 'Change background to professional office', 'Add better lighting', 'Remove background'..."
                  value={editPrompt}
                  onChange={(e) => setEditPrompt(e.target.value)}
                  className="border-0 bg-muted/30 focus:bg-white transition-colors resize-none"
                  rows={3}
                />
                <div className="flex gap-3 mt-4">
                  <Button
                    onClick={handleEditPhoto}
                    disabled={!editPrompt.trim() || isEditing}
                    className="bg-accent hover:bg-accent/90 text-white"
                  >
                    {isEditing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                        Enhancing...
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-4 w-4 mr-2" />
                        Enhance Photo
                      </>
                    )}
                  </Button>
                  <Button variant="outline" onClick={() => setEditPrompt("")} disabled={isEditing}>
                    Clear
                  </Button>
                </div>
              </div>

              {editedPhotoUrl && (
                <div className="bg-white rounded-xl p-6 border border-border/50">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                      <span className="text-white text-xs">✓</span>
                    </div>
                    <h4 className="font-medium text-foreground">Enhanced Photo Ready</h4>
                  </div>
                  <img
                    src={editedPhotoUrl || "/placeholder.svg"}
                    alt="Enhanced preview"
                    className="w-full max-h-64 rounded-lg object-cover shadow-sm mb-4"
                    onLoad={() => console.log("[v0] Successfully loaded edited photo:", editedPhotoUrl)}
                    onError={(e) => {
                      console.error("[v0] Failed to load edited photo from URL:", editedPhotoUrl)
                      console.error("[v0] Image error event:", e)
                    }}
                  />
                  <Button
                    onClick={handleDownloadImage}
                    variant="outline"
                    className="w-full border-green-200 text-green-700 hover:bg-green-50 bg-transparent"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download Enhanced Photo
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {(isEditing || isGenerating || progress > 0) && (
          <Card className="mb-12 border border-primary/20 bg-gradient-to-r from-primary/5 to-accent/5">
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                    <span className="font-medium text-foreground">{currentStep}</span>
                  </div>
                  <Badge variant="secondary" className="font-mono">
                    {progress}%
                  </Badge>
                </div>
                <Progress value={progress} className="w-full h-2" />
              </div>
            </CardContent>
          </Card>
        )}

        <Card className="mb-12 border border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5 shadow-lg">
          <CardContent className="pt-8 pb-8">
            <div className="text-center space-y-6">
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center">
                  <Play className="h-6 w-6 text-primary" />
                </div>
                <ArrowRight className="h-5 w-5 text-muted-foreground" />
                <div className="w-12 h-12 bg-accent/10 rounded-full flex items-center justify-center">
                  <Sparkles className="h-6 w-6 text-accent" />
                </div>
              </div>
              <div>
                <h3 className="text-2xl font-bold text-foreground mb-2">Generate Your Avatar Video</h3>
                <p className="text-muted-foreground">
                  Create your AI-powered talking avatar using {editedPhotoUrl ? "your enhanced photo" : "your photo"}{" "}
                  and audio
                </p>
              </div>
              <Button
                onClick={handleGenerateVideo}
                disabled={!photo || !audio || isGenerating}
                size="lg"
                className="bg-primary hover:bg-primary/90 text-white px-8 py-3 text-lg font-medium shadow-lg hover:shadow-xl transition-all duration-300"
              >
                {isGenerating ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-3" />
                    Generating Video...
                  </>
                ) : (
                  <>
                    <Play className="h-5 w-5 mr-3" />
                    Generate Avatar Video
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {videoResult && (
          <Card className="mb-12 border border-green-200 bg-gradient-to-br from-green-50 to-primary/5 shadow-xl">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <CardTitle className="text-xl text-green-800">Your Avatar Video is Ready!</CardTitle>
                  <CardDescription className="text-green-600">
                    Your AI-generated talking avatar has been created successfully
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-white rounded-xl p-4 border border-green-200 shadow-sm">
                <video
                  src={videoResult}
                  controls
                  className="w-full max-h-96 rounded-lg shadow-sm"
                  onLoadedData={() => console.log("[v0] Video loaded successfully:", videoResult)}
                  onError={(e) => console.error("[v0] Video loading error:", e)}
                >
                  Your browser does not support the video tag.
                </video>
              </div>
              <div className="flex gap-4">
                <Button
                  onClick={handleDownload}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white shadow-lg"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Download Video
                </Button>
                <Button
                  variant="outline"
                  onClick={resetApp}
                  className="border-green-200 text-green-700 hover:bg-green-50 bg-transparent"
                >
                  Create Another Avatar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
