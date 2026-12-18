declare const __PSYBER_HOSTED__: boolean;

// Vercel builds are hosted. Local Vite builds remain local unless explicitly configured.
export const isHostedDeployment = __PSYBER_HOSTED__;
