"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Send, CheckCircle, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  demoFormSchema,
  type DemoFormData,
} from "@/lib/validations";

export function DemoForm() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<
    "idle" | "success" | "error"
  >("idle");

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<DemoFormData, unknown, DemoFormData>({
    resolver: zodResolver(demoFormSchema) as any,
    defaultValues: {
      newsletter: false,
    },
  });

  const onSubmit = async (data: DemoFormData) => {
    setIsSubmitting(true);
    setSubmitStatus("idle");

    try {
      const response = await fetch("/api/demo", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (response.ok) {
        setSubmitStatus("success");
        reset();
      } else {
        setSubmitStatus("error");
      }
    } catch {
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitStatus === "success") {
    return (
      <div className="rounded-lg border border-glow-primary/50 bg-glow-primary/10 p-8 text-center">
        <CheckCircle className="mx-auto mb-4 h-12 w-12 text-glow-primary" />
        <h3 className="mb-2 text-xl font-semibold">Demo Request Sent!</h3>
        <p className="text-muted-foreground">
          Thank you for your interest. Our team will contact you within 24
          hours to schedule your demo.
        </p>
        <button
          onClick={() => setSubmitStatus("idle")}
          className="mt-4 text-sm text-glow-primary hover:underline"
        >
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form
      id="demo-form"
      onSubmit={handleSubmit(onSubmit)}
      className="space-y-6 rounded-lg border border-border bg-card p-6"
    >
      {submitStatus === "error" && (
        <div className="flex items-center gap-2 rounded-md bg-destructive/10 p-4 text-sm text-destructive">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>
            Something went wrong. Please try again or contact us directly.
          </span>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="name" className="text-sm font-medium">
          Full Name <span className="text-destructive">*</span>
        </label>
        <input
          id="name"
          type="text"
          {...register("name")}
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
            "file:border-0 file:bg-transparent file:text-sm file:font-medium",
            "placeholder:text-muted-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            errors.name && "border-destructive"
          )}
          placeholder="Dr. Jane Smith"
        />
        {errors.name && (
          <p className="text-sm text-destructive">{errors.name.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium">
          Work Email <span className="text-destructive">*</span>
        </label>
        <input
          id="email"
          type="email"
          {...register("email")}
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            errors.email && "border-destructive"
          )}
          placeholder="jane.smith@hospital.org"
        />
        {errors.email && (
          <p className="text-sm text-destructive">{errors.email.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="organization" className="text-sm font-medium">
          Organization <span className="text-destructive">*</span>
        </label>
        <input
          id="organization"
          type="text"
          {...register("organization")}
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            errors.organization && "border-destructive"
          )}
          placeholder="General Hospital"
        />
        {errors.organization && (
          <p className="text-sm text-destructive">
            {errors.organization.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="role" className="text-sm font-medium">
          Your Role <span className="text-destructive">*</span>
        </label>
        <select
          id="role"
          {...register("role")}
          className={cn(
            "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            errors.role && "border-destructive"
          )}
        >
          <option value="">Select your role</option>
          <option value="physician">Physician</option>
          <option value="researcher">Medical Researcher</option>
          <option value="pharmacist">Pharmacist</option>
          <option value="nurse">Nurse</option>
          <option value="student">Medical Student</option>
          <option value="other">Other</option>
        </select>
        {errors.role && (
          <p className="text-sm text-destructive">{errors.role.message}</p>
        )}
      </div>

      <div className="space-y-2">
        <label htmlFor="useCase" className="text-sm font-medium">
          How will you use OpenMedica? <span className="text-destructive">*</span>
        </label>
        <textarea
          id="useCase"
          {...register("useCase")}
          rows={4}
          className={cn(
            "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            errors.useCase && "border-destructive"
          )}
          placeholder="Describe your research workflow and how OpenMedica would help..."
        />
        {errors.useCase && (
          <p className="text-sm text-destructive">{errors.useCase.message}</p>
        )}
      </div>

      <div className="flex items-center space-x-2">
        <input
          id="newsletter"
          type="checkbox"
          {...register("newsletter")}
          className="h-4 w-4 rounded border-input text-glow-primary focus:ring-2 focus:ring-ring focus:ring-offset-2"
        />
        <label htmlFor="newsletter" className="text-sm text-muted-foreground">
          Keep me updated with OpenMedica news and releases
        </label>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={cn(
          "inline-flex w-full items-center justify-center rounded-md bg-glow-primary px-8 py-3 text-sm font-semibold text-primary-foreground shadow-lg shadow-glow-primary/25 transition-colors",
          "hover:bg-glow-primary/90",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:pointer-events-none disabled:opacity-50"
        )}
      >
        {isSubmitting ? (
          <>Processing...</>
        ) : (
          <>
            Request Demo
            <Send className="ml-2 h-4 w-4" />
          </>
        )}
      </button>

      <p className="text-center text-xs text-muted-foreground">
        By submitting, you agree to our{" "}
        <a href="#" className="underline hover:text-glow-primary">
          Privacy Policy
        </a>
        . We&apos;ll never share your information.
      </p>
    </form>
  );
}
