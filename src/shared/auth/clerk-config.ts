/** Return true when Clerk keys have been supplied instead of example placeholders. */
export function isClerkConfigured(): boolean {
  const publishable = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "";
  const secret = process.env.CLERK_SECRET_KEY ?? "";

  return (
    /^pk_(test|live)_\S+$/.test(publishable) &&
    !publishable.includes("replace_") &&
    /^sk_(test|live)_\S+$/.test(secret) &&
    !secret.includes("replace_")
  );
}
