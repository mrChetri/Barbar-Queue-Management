/** Return true when usable Clerk keys are present in environment variables. */
export function isClerkConfigured(): boolean {
  const publishable = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const secret = process.env.CLERK_SECRET_KEY ?? "";

  return (
    publishable.startsWith("pk_") &&
    !publishable.includes("replace_me") &&
    secret.startsWith("sk_") &&
    !secret.includes("replace_me")
  );
}
