export const MANUAL_UPDATE_POLICY = Object.freeze({
  delivery: "manual-after-review" as const,
  supportsBackgroundInstall: false,
  title: "Manual updates only",
  description:
    "Updates are installed only after their source and release notes have been reviewed.",
  actionLabel: "View releases",
  releaseUrl: "https://github.com/vladmir-bc/poe2-gfn-price-checker/releases",
});
