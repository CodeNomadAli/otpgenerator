"use client"

import { useState, useEffect, useCallback } from "react"
import Image from "next/image"
import { 
  Shield, 
  Phone, 
  CheckCircle2, 
  ArrowRight, 
  RefreshCw,
  Sparkles,
  ChevronDown,
  Search,
  X
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"

// Country type definition
interface Country {
  name: {
    common: string
  }
  flags: {
    png: string
  }
  idd: {
    root: string
    suffixes?: string[]
  }
  cca2: string
}

// Formatted country for our selector
interface FormattedCountry {
  name: string
  flag: string
  code: string
  dialCode: string
}

// OTP Resend timer duration in seconds
const RESEND_TIMER = 60

export default function OTPVerificationPage() {
  // State management
  const [countries, setCountries] = useState<FormattedCountry[]>([])
  const [selectedCountry, setSelectedCountry] = useState<FormattedCountry | null>(null)
  const [phoneNumber, setPhoneNumber] = useState("")
  const [otp, setOtp] = useState("")
  const [generatedOtp, setGeneratedOtp] = useState("")
  const [step, setStep] = useState<"phone" | "otp" | "success">("phone")
  const [isLoading, setIsLoading] = useState(false)
  const [isLoadingCountries, setIsLoadingCountries] = useState(true)
  const [error, setError] = useState("")
  const [resendTimer, setResendTimer] = useState(0)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")

  // Fetch countries from REST Countries API
  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await fetch("https://restcountries.com/v3.1/all?fields=name,flags,idd,cca2")
        const data: Country[] = await response.json()
        
        const formatted: FormattedCountry[] = data
          .filter(country => country.idd.root)
          .map(country => ({
            name: country.name.common,
            flag: country.flags.png,
            code: country.cca2,
            dialCode: country.idd.root + (country.idd.suffixes?.[0] || "")
          }))
          .sort((a, b) => a.name.localeCompare(b.name))
        
        setCountries(formatted)
        
        // Set default country (US)
        const defaultCountry = formatted.find(c => c.code === "US") || formatted[0]
        setSelectedCountry(defaultCountry)
      } catch (err) {
        console.error("Failed to fetch countries:", err)
        setError("Failed to load countries. Please refresh the page.")
      } finally {
        setIsLoadingCountries(false)
      }
    }

    fetchCountries()
  }, [])

  // Resend timer countdown
  useEffect(() => {
    if (resendTimer > 0) {
      const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000)
      return () => clearTimeout(timer)
    }
  }, [resendTimer])

  // Generate a random 6-digit OTP
  const generateOTP = useCallback(() => {
    const newOtp = Math.floor(100000 + Math.random() * 900000).toString()
    setGeneratedOtp(newOtp)
    return newOtp
  }, [])

  // Send OTP via backend API
  const sendOTP = async () => {
    if (!selectedCountry || !phoneNumber) {
      setError("Please select a country and enter your phone number")
      return
    }

    // Validate phone number (basic validation)
    if (phoneNumber.length < 6 || phoneNumber.length > 15) {
      setError("Please enter a valid phone number")
      return
    }

    setIsLoading(true)
    setError("")

    try {
      const newOtp = generateOTP()
      const fullPhoneNumber = selectedCountry.dialCode + phoneNumber

      const response = await fetch("/api/send-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone: fullPhoneNumber,
          otp: newOtp,
        }),
      })

      const data = await response.json()

      if (data.success) {
        setStep("otp")
        setResendTimer(RESEND_TIMER)
      } else {
        setError(data.message || "Failed to send OTP. Please try again.")
      }
    } catch (err) {
      console.error("Error sending OTP:", err)
      setError("Failed to send OTP. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  // Verify OTP
  const verifyOTP = async () => {
  if (otp.length !== 6) {
    setError("Please enter the complete 6-digit OTP");
    return;
  }

  setIsLoading(true);
  setError("");

  try {
    const res = await fetch("/api/verify-otp", { // your Next.js route
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone: phoneNumber, code: otp }), // send OTP & phone
    });

    const data = await res.json();

    if (data.success && data.status === "approved") {
      setStep("success");
    } else {
      setError("Invalid OTP. Please try again.");
    }

  } catch (err) {
    setError("Verification failed. Please try again.");
  }

  setIsLoading(false);
};

  // Resend OTP
  const resendOTP = async () => {
    if (resendTimer > 0) return
    setOtp("")
    await sendOTP()
  }

  // Filter countries based on search
  const filteredCountries = countries.filter(country =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    country.dialCode.includes(searchQuery) ||
    country.code.toLowerCase().includes(searchQuery.toLowerCase())
  )

  // Phone Input Step
  const renderPhoneStep = () => (
    <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-card/95 backdrop-blur-sm">
      <CardHeader className="text-center pb-2">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Phone className="h-8 w-8 text-primary" />
        </div>
        <CardTitle className="text-2xl font-bold">Number  Verification</CardTitle>
        <CardDescription className="text-base">
          Enter your phone number to receive a secure OTP
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Country Selector */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Country</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2.5 text-sm shadow-xs transition-colors hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring"
              disabled={isLoadingCountries}
            >
              {isLoadingCountries ? (
                <span className="flex items-center gap-2 text-muted-foreground">
                  <Spinner className="size-4" />
                  Loading countries...
                </span>
              ) : selectedCountry ? (
                <span className="flex items-center gap-3">
                  <Image
                    src={selectedCountry.flag}
                    alt={`${selectedCountry.name} flag`}
                    width={24}
                    height={16}
                    className="rounded-sm object-cover"
                  />
                  <span className="font-medium">{selectedCountry.name}</span>
                  <span className="text-muted-foreground">({selectedCountry.dialCode})</span>
                </span>
              ) : (
                <span className="text-muted-foreground">Select a country</span>
              )}
              <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isDropdownOpen ? "rotate-180" : ""}`} />
            </button>

            {/* Dropdown */}
            {isDropdownOpen && (
              <div className="absolute z-50 mt-1 w-full rounded-md border border-input bg-popover shadow-lg">
                {/* Search input */}
                <div className="p-2 border-b border-input">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search countries..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-8 pr-8"
                      autoFocus
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
                
                {/* Country list */}
                <div className="max-h-60 overflow-y-auto p-1">
                  {filteredCountries.length > 0 ? (
                    filteredCountries.map((country) => (
                      <button
                        key={country.code}
                        type="button"
                        onClick={() => {
                          setSelectedCountry(country)
                          setIsDropdownOpen(false)
                          setSearchQuery("")
                        }}
                        className={`flex w-full items-center gap-3 rounded-sm px-2 py-2 text-sm transition-colors hover:bg-accent ${
                          selectedCountry?.code === country.code ? "bg-accent" : ""
                        }`}
                      >
                        <Image
                          src={country.flag}
                          alt={`${country.name} flag`}
                          width={24}
                          height={16}
                          className="rounded-sm object-cover"
                        />
                        <span className="flex-1 text-left font-medium">{country.name}</span>
                        <span className="text-muted-foreground">{country.dialCode}</span>
                      </button>
                    ))
                  ) : (
                    <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                      No countries found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Phone Number Input */}
        <div className="space-y-2">
          <label className="text-sm font-medium text-foreground">Phone Number</label>
          <div className="flex gap-2">
            <div className="flex h-9 min-w-[80px] items-center justify-center rounded-md border border-input bg-muted px-3 text-sm font-medium">
              {selectedCountry?.dialCode || "+1"}
            </div>
            <Input
              type="tel"
              placeholder="Enter phone number"
              value={phoneNumber}
              onChange={(e) => {
                // Only allow numbers
                const value = e.target.value.replace(/\D/g, "")
                setPhoneNumber(value)
                setError("")
              }}
              className="flex-1"
              maxLength={15}
            />
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {/* Send OTP Button */}
        <Button
          onClick={sendOTP}
          disabled={isLoading || !selectedCountry || !phoneNumber}
          className="w-full h-11 text-base font-semibold"
          size="lg"
        >
          {isLoading ? (
            <>
              <Spinner className="mr-2" />
              Sending OTP...
            </>
          ) : (
            <>
              Send OTP
              <ArrowRight className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>

        {/* Security Note */}
        <p className="text-center text-xs text-muted-foreground">
          <Shield className="inline-block h-3 w-3 mr-1" />
          Your phone number is secured with end-to-end encryption
        </p>
      </CardContent>
    </Card>
  )

  // OTP Verification Step
  const renderOTPStep = () => (
    <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-card/95 backdrop-blur-sm">
      <CardHeader className="text-center pb-2">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
          <Shield className="h-8 w-8 text-primary" />
        </div>
        <CardTitle className="text-2xl font-bold">Enter Verification Code</CardTitle>
        <CardDescription className="text-base">
          {"We've sent a 6-digit code to"}<br />
          <span className="font-semibold text-foreground">
            {selectedCountry?.dialCode} {phoneNumber}
          </span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* OTP Input */}
        <div className="flex justify-center">
          <InputOTP
            maxLength={6}
            value={otp}
            onChange={(value) => {
              setOtp(value)
              setError("")
            }}
          >
            <InputOTPGroup>
              <InputOTPSlot index={0} className="h-12 w-12 text-lg font-bold" />
              <InputOTPSlot index={1} className="h-12 w-12 text-lg font-bold" />
              <InputOTPSlot index={2} className="h-12 w-12 text-lg font-bold" />
              <InputOTPSlot index={3} className="h-12 w-12 text-lg font-bold" />
              <InputOTPSlot index={4} className="h-12 w-12 text-lg font-bold" />
              <InputOTPSlot index={5} className="h-12 w-12 text-lg font-bold" />
            </InputOTPGroup>
          </InputOTP>
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive text-center">
            {error}
          </div>
        )}

        {/* Verify Button */}
        <Button
          onClick={verifyOTP}
          disabled={isLoading || otp.length !== 6}
          className="w-full h-11 text-base font-semibold"
          size="lg"
        >
          {isLoading ? (
            <>
              <Spinner className="mr-2" />
              Verifying...
            </>
          ) : (
            <>
              Verify OTP
              <CheckCircle2 className="ml-2 h-4 w-4" />
            </>
          )}
        </Button>

        {/* Resend Timer */}
        <div className="text-center">
          {resendTimer > 0 ? (
            <p className="text-sm text-muted-foreground">
              Resend code in <span className="font-semibold text-foreground">{resendTimer}s</span>
            </p>
          ) : (
            <button
              type="button"
              onClick={resendOTP}
              disabled={isLoading}
              className="inline-flex items-center text-sm font-medium text-primary hover:underline disabled:opacity-50"
            >
              <RefreshCw className="mr-1 h-3 w-3" />
              Resend Code
            </button>
          )}
        </div>

        {/* Change Number */}
        <button
          type="button"
          onClick={() => {
            setStep("phone")
            setOtp("")
            setError("")
          }}
          className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Change phone number
        </button>
      </CardContent>
    </Card>
  )

  // Success Dashboard
  const renderSuccessStep = () => (
    <Card className="w-full max-w-md mx-auto shadow-2xl border-0 bg-card/95 backdrop-blur-sm">
      <CardHeader className="text-center pb-4">
        <div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30">
          <CheckCircle2 className="h-10 w-10 text-green-600 dark:text-green-400" />
        </div>
        <CardTitle className="text-2xl font-bold text-green-600 dark:text-green-400">
          Verification Successful!
        </CardTitle>
        <CardDescription className="text-base">
          Your phone number has been verified
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* VIP Dashboard Preview */}
        <div className="rounded-lg border border-border bg-muted/50 p-4 space-y-4">
          <div className="flex items-center gap-3">
            
            <div>
              <p className="font-semibold">Your Number Verified</p>
              <p className="text-sm text-muted-foreground">
                {selectedCountry?.dialCode} {phoneNumber}
              </p>
            </div>
            <Sparkles className="ml-auto h-5 w-5 text-yellow-500" />
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Verification Status</span>
              <span className="flex items-center gap-1 text-green-600 dark:text-green-400 font-medium">
                <CheckCircle2 className="h-3 w-3" />
                Verified
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground"> Since</span>
              <span className="font-medium">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Continue Button */}
        <Button
          onClick={() => {
            // Reset everything for demo purposes
            setStep("phone")
            setPhoneNumber("")
            setOtp("")
            setGeneratedOtp("")
            setError("")
          }}
          className="w-full h-11 text-base font-semibold"
          size="lg"
        >
          Verify Other one
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </CardContent>
    </Card>
  )

  return (
   <main className="relative min-h-screen flex items-center justify-center p-5 sm:p-6 lg:p-8 overflow-hidden">

  {/* Background Video */}
  <video
    className="absolute top-0 left-0 w-full h-full object-cover"
    src="/video.mp4" // replace with your video path
    autoPlay
    loop
    muted
  />

  {/* Gradient Overlay + Animated Orbs */}
  <div className="absolute inset-0 pointer-events-none overflow-hidden">
    {/* Gradient overlay */}
    <div className="absolute inset-0 bg-gradient-to-br from-white-50 via-white to-slate-100/80 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950"></div>

    {/* Animated background orbs */}
    <div className="absolute -top-20 -left-20 sm:-top-32 sm:-left-32 w-64 h-64 sm:w-96 sm:h-96 bg-indigo-500/6 dark:bg-indigo-600/8 rounded-full blur-3xl animate-pulse-slow" />
    <div className="absolute -bottom-20 -right-20 sm:-bottom-32 sm:-right-32 w-64 h-64 sm:w-96 sm:h-96 bg-violet-500/6 dark:bg-violet-600/8 rounded-full blur-3xl animate-pulse-slow delay-1500" />
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_70%,rgba(99,102,241,0.04),transparent_50%)] dark:bg-[radial-gradient(circle_at_30%_70%,rgba(99,102,241,0.06),transparent_50%)]" />
  </div>

  {/* Content wrapper */}
  <div className="relative w-full max-w-md md:max-w-lg space-y-8 sm:space-y-10 z-10">
    {/* Top brand / step indicator */}
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
      <div className="flex items-center gap-2.5"></div>

      {/* Step progress dots */}
      <div className="flex gap-2">
        <div className={`h-2.5 w-10 rounded-full transition-all duration-500 ${
          step === "phone" ? "bg-primary shadow-sm shadow-primary/30" :
          step === "otp" || step === "success" ? "bg-primary/40" : "bg-muted"
        }`} />
        <div className={`h-2.5 w-10 rounded-full transition-all duration-500 ${
          step === "otp" ? "bg-primary shadow-sm shadow-primary/30" :
          step === "success" ? "bg-primary/40" : "bg-muted"
        }`} />
        <div className={`h-2.5 w-10 rounded-full transition-all duration-500 ${
          step === "success" ? "bg-primary shadow-sm shadow-primary/30" : "bg-muted"
        }`} />
      </div>
    </div>

    {/* Card container */}
    <div className={`
      rounded-2xl border border-border/60 bg-card/80 backdrop-blur-xl
      shadow-xl shadow-black/5 dark:shadow-black/30
      transition-all duration-300
      ${step === "success" ? "scale-[1.02] shadow-2xl shadow-green-500/10" : ""}
    `}>
      {step === "phone" && renderPhoneStep()}
      {step === "otp" && renderOTPStep()}
      {step === "success" && renderSuccessStep()}
    </div>

    {/* Footer */}
    <div className="text-center space-y-1.5">
      <p className="text-xs text-muted-foreground/80 font-medium">
        Secured with end-to-end encryption
      </p>
      <p className="text-xs text-muted-foreground/60">
        Powered by <span className="text-primary/80">Axoraweb Solutions</span>
      </p>
    </div>
  </div>

</main>
  )
}
