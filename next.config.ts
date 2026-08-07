import type { NextConfig } from "next";

/**
 * Avatars, highlight thumbnails and opportunity images all live in Supabase
 * Storage, whose hostname is project-specific. Deriving the remote pattern from
 * the same env var the client uses keeps the two from drifting apart, and keeps
 * the allowlist narrow — public storage objects only.
 */
function supabaseImagePatterns(): NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return [];

  try {
    return [
      {
        protocol: "https",
        hostname: new URL(url).hostname,
        pathname: "/storage/v1/object/public/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseImagePatterns(),
  },
};

export default nextConfig;
